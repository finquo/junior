import { eq } from "drizzle-orm";
import { tryAPI } from "utils";
import { generateDefaultPassword } from "@/auth/config";
import { DEFAULT_PURCHASE_EXPIRY, getCourseExpiryDate } from "@/config/course";
import { schema } from "@/db";
import { auth, db } from "@/services";
import { findBuyer } from "./buyer";

/**
 * Turns a paid order into a student account (or reuses the existing one),
 * enrols them in every item and records one payment per course.
 * Runs once: it does nothing when `fulfilledAt` is already set.
 */
export const fulfilOrder = async (orderId: string) => {
	const order = await tryAPI(
		"cashfree-fulfil-find-order",
		db.query.purchaseOrder.findFirst({ where: { id: orderId } }),
	);

	if (!order || order.status !== "paid" || order.fulfilledAt) return null;

	const { user: existing, nonStudent } = await findBuyer(
		order.email,
		order.phoneNumber,
	);

	if (nonStudent) {
		console.error("Cashfree order belongs to a non-student", orderId);
		return null;
	}

	let studentId = existing?.id;
	let password: string | undefined;

	if (!studentId) {
		password = generateDefaultPassword({
			name: order.name,
			email: order.email,
			number: order.phoneNumber,
		});
		const created = await tryAPI(
			"cashfree-fulfil-create-student-account",
			auth.api.createUser({
				body: {
					name: order.name,
					email: order.email,
					password,
					role: "student",
					data: {
						phoneNumber: order.phoneNumber,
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
					country: order.country,
					currency: order.currency,
				})
				.onConflictDoNothing();

			const expiresAt = getCourseExpiryDate(DEFAULT_PURCHASE_EXPIRY);

			for (const item of order.items) {
				const insertEnrollment = tx.insert(schema.studentCourse).values({
					studentId: id,
					courseId: item.courseId,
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
