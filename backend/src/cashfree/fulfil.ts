import { eq, sql } from "drizzle-orm";
import { tryAPI } from "utils";
import { generateDefaultPassword } from "@/auth/config";
import { DEFAULT_PURCHASE_EXPIRY, getCourseExpiryDate } from "@/config/course";
import { schema } from "@/db";
import { auth, db } from "@/services";
import { findBuyer } from "./buyer";

/**
 * Marks a paid order as fulfilled. When it holds a course or program, it also
 * turns the buyer into a student account (or reuses the existing one), enrols
 * them in every course and records one payment per course. Workshop and custom
 * items need no account, so those orders are only marked fulfilled.
 * Runs once: it does nothing when `fulfilledAt` is already set.
 */
export const fulfilOrder = async (orderId: string) => {
	const order = await tryAPI(
		"cashfree-fulfil-find-order",
		db.query.purchaseOrder.findFirst({ where: { id: orderId } }),
	);

	if (!order || order.status !== "paid" || order.fulfilledAt) return null;

	const { name, email, phoneNumber } = order;

	if (!name || !email || !phoneNumber) {
		console.error("Cashfree order has no buyer details", orderId);
		return null;
	}

	const needsAccount = order.items.some(
		(item) => item.type === "course" || item.type === "program",
	);

	if (!needsAccount) {
		const marked = await tryAPI(
			"cashfree-fulfil-mark-fulfilled",
			db
				.update(schema.purchaseOrder)
				.set({ fulfilledAt: new Date() })
				.where(eq(schema.purchaseOrder.id, order.id)),
		);

		if (!marked) return null;

		return { studentId: null, isNew: false, order, password: undefined };
	}

	const { user: existing, nonStudent } = await findBuyer(email, phoneNumber);

	if (nonStudent) {
		console.error("Cashfree order belongs to a non-student", orderId);
		return null;
	}

	let studentId = existing?.id;
	let password: string | undefined;

	if (!studentId) {
		password = generateDefaultPassword({
			name,
			email,
			number: phoneNumber,
		});
		const created = await tryAPI(
			"cashfree-fulfil-create-student-account",
			auth.api.createUser({
				body: {
					name,
					email,
					password,
					role: "student",
					data: {
						phoneNumber,
						phoneNumberVerified: false,
					},
				},
			}),
		);

		studentId = created?.user.id;
	}

	if (!studentId) return null;

	const id = studentId;

	const done = await tryAPI(
		"cashfree-fulfil-enrol-student",
		db.transaction(async (tx) => {
			await tx
				.insert(schema.student)
				.values({
					id,
					paid: true,
					amount: 0,
					remaining: 0,
					country: order.country ?? "IN",
					currency: order.currency,
				})
				.onConflictDoNothing();

			const expiresAt = getCourseExpiryDate(DEFAULT_PURCHASE_EXPIRY);

			for (const item of order.items) {
				if (item.type !== "course") continue;

				const insertEnrollment = tx.insert(schema.studentCourse).values({
					studentId: id,
					courseId: item.id,
					orderId: order.id,
					expiresAt,
					amount: item.amount,
					remaining: 0,
					currency: order.currency,
				});

				await (item.complimentary
					? insertEnrollment.onConflictDoNothing()
					: insertEnrollment.onConflictDoUpdate({
							target: [
								schema.studentCourse.studentId,
								schema.studentCourse.courseId,
							],
							set: { orderId: order.id, expiresAt },
						}));
			}

			// Counted here so it runs once per paid order, never for abandoned checkouts.
			if (order.couponId)
				await tx
					.update(schema.coupon)
					.set({ usedCount: sql`${schema.coupon.usedCount} + 1` })
					.where(eq(schema.coupon.id, order.couponId));

			await tx
				.update(schema.purchaseOrder)
				.set({ fulfilledAt: new Date() })
				.where(eq(schema.purchaseOrder.id, order.id));

			return true;
		}),
	);

	if (!done) return null;

	return { studentId: id, isNew: !existing, order, password };
};
