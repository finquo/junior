import { and, desc, eq } from "drizzle-orm";
import { CurrencyZod } from "utils";
import z from "zod";
import { getAPI, getError, getRolesProcedure, tryAPI } from "@/api/procedure";
import { schema } from "@/db";
import { Increment } from "@/db/utils";
import {
	InsertCoursePaymentSchema,
	SelectCoursePaymentSchema,
} from "@/db/zod";
import { db } from "@/services";
import { MapRole } from "@/utils/role";

async function getEnrollment(studentId: string, courseId: string) {
	const rows = await tryAPI(
		"db-core-course-payment-get-enrollment",
		db
			.select()
			.from(schema.studentCourse)
			.where(
				and(
					eq(schema.studentCourse.studentId, studentId),
					eq(schema.studentCourse.courseId, courseId),
				),
			)
			.limit(1),
	);

	return rows?.[0] ?? null;
}

export const coursePaymentRouter = {
	list: getRolesProcedure(["admin", "scheduler", "financier"])
		.input(
			z.object({
				studentId: z.string().optional(),
				courseId: z.string().optional(),
			}),
		)
		.handler(async ({ input, context }) => {
			const rows = await getAPI(
				"db-core-list-course-payments-query",
				db
					.select({ payment: schema.coursePayment })
					.from(schema.coursePayment)
					.innerJoin(
						schema.student,
						eq(schema.coursePayment.studentId, schema.student.id),
					)
					.where(
						and(
							input.studentId
								? eq(schema.coursePayment.studentId, input.studentId)
								: undefined,
							input.courseId
								? eq(schema.coursePayment.course, input.courseId)
								: undefined,
							MapRole(context.role, {
								admin: undefined,
								financier: undefined,
								scheduler: eq(schema.student.supervisorId, context.user.id),
							}),
						),
					)
					.orderBy(desc(schema.coursePayment.createdAt)),
				[],
			);

			return rows.map((row) => row.payment);
		}),
	get: getRolesProcedure(["admin", "scheduler", "financier"])
		.input(
			SelectCoursePaymentSchema.pick({
				id: true,
			}),
		)
		.handler(async ({ input, context }) => {
			const rows = await tryAPI(
				"db-core-get-course-payment-query",
				db
					.select({ payment: schema.coursePayment })
					.from(schema.coursePayment)
					.innerJoin(
						schema.student,
						eq(schema.coursePayment.studentId, schema.student.id),
					)
					.where(
						and(
							eq(schema.coursePayment.id, input.id),
							MapRole(context.role, {
								admin: undefined,
								financier: undefined,
								scheduler: eq(schema.student.supervisorId, context.user.id),
							}),
						),
					)
					.limit(1),
			);

			const payment = rows?.[0]?.payment;
			if (!payment) return null;

			const enrollment = await getEnrollment(
				payment.studentId,
				payment.course,
			);

			return { ...payment, enrollment };
		}),
	enrollments: getRolesProcedure(["admin", "scheduler", "financier"])
		.input(z.object({ studentId: z.string() }))
		.handler(async ({ input, context }) => {
			const students = await getAPI(
				"db-core-course-payment-get-student",
				db
					.select({ id: schema.student.id })
					.from(schema.student)
					.where(
						and(
							eq(schema.student.id, input.studentId),
							MapRole(context.role, {
								admin: undefined,
								financier: undefined,
								scheduler: eq(schema.student.supervisorId, context.user.id),
							}),
						),
					)
					.limit(1),
				[],
			);

			if (!students[0]) return [];

			const rows = await getAPI(
				"db-core-list-course-payment-enrollments",
				db
					.select({
						enrollment: schema.studentCourse,
						courseName: schema.course.name,
					})
					.from(schema.studentCourse)
					.innerJoin(
						schema.course,
						eq(schema.studentCourse.courseId, schema.course.id),
					)
					.where(eq(schema.studentCourse.studentId, input.studentId))
					.orderBy(desc(schema.studentCourse.enrolledAt)),
				[],
			);

			return rows.map((row) => ({
				...row.enrollment,
				name: row.courseName,
			}));
		}),
	create: getRolesProcedure(["admin", "financier"])
		.input(
			InsertCoursePaymentSchema.pick({
				amount: true,
				paidAt: true,
				transactionId: true,
				paymentMethod: true,
			}).extend({
				studentId: z.string(),
				courseId: z.string(),
				currency: CurrencyZod.optional(),
			}),
		)
		.handler(async ({ input }) => {
			const enrollment = await getEnrollment(input.studentId, input.courseId);

			if (!enrollment)
				throw getError("NOT_FOUND", "Course enrollment not found");

			if (input.amount > enrollment.remaining)
				throw getError(
					"INPUT_VALIDATION_FAILED",
					"Payment amount cannot exceed the remaining amount",
				);

			const remaining = enrollment.remaining - input.amount;
			const currency = input.currency ?? enrollment.currency ?? "INR";

			return await tryAPI(
				"db-core-create-course-payment-query",
				db.transaction(async (tx) => {
					const payments = await tx
						.insert(schema.coursePayment)
						.values({
							studentId: input.studentId,
							course: input.courseId,
							amount: input.amount,
							paidAt: input.paidAt ?? new Date(),
							currency,
							transactionId: input.transactionId ?? null,
							paymentMethod: input.paymentMethod,
						})
						.returning();

					const enrollments = await tx
						.update(schema.studentCourse)
						.set({ remaining })
						.where(
							and(
								eq(schema.studentCourse.studentId, input.studentId),
								eq(schema.studentCourse.courseId, input.courseId),
							),
						)
						.returning();

					return {
						payment: payments[0],
						enrollment: enrollments[0],
					};
				}),
			);
		}),
	update: getRolesProcedure(["admin"])
		.input(
			SelectCoursePaymentSchema.pick({
				amount: true,
				paidAt: true,
				paymentMethod: true,
			})
				.partial()
				.extend({
					id: z.string(),
					amount: z.number().int().gt(0).optional(),
					transactionId: z.string().optional(),
				}),
		)
		.handler(async ({ input }) => {
			const payment = await tryAPI(
				"db-core-update-course-payment-get-payment",
				db.query.coursePayment.findFirst({
					where: { id: input.id },
				}),
			);

			if (!payment) throw getError("NOT_FOUND", "Payment not found");

			const enrollment = await getEnrollment(
				payment.studentId,
				payment.course,
			);

			if (
				input.amount === undefined &&
				input.paidAt === undefined &&
				input.transactionId === undefined &&
				input.paymentMethod === undefined
			)
				return { payment, enrollment };

			const newAmount = input.amount ?? payment.amount;

			if (newAmount !== payment.amount && !enrollment)
				throw getError("NOT_FOUND", "Course enrollment not found");

			if (newAmount !== payment.amount && enrollment) {
				const difference = newAmount - payment.amount;

				if (difference > enrollment.remaining)
					throw getError(
						"INPUT_VALIDATION_FAILED",
						"Payment amount cannot exceed the remaining amount",
					);

				const remaining = enrollment.remaining - difference;

				return await tryAPI(
					"db-core-update-course-payment-query",
					db.transaction(async (tx) => {
						const payments = await tx
							.update(schema.coursePayment)
							.set({
								amount: newAmount,
								paidAt: input.paidAt ? new Date(input.paidAt) : undefined,
								transactionId: input.transactionId ?? undefined,
								paymentMethod: input.paymentMethod,
							})
							.where(eq(schema.coursePayment.id, payment.id))
							.returning();

						const enrollments = await tx
							.update(schema.studentCourse)
							.set({ remaining })
							.where(
								and(
									eq(schema.studentCourse.studentId, payment.studentId),
									eq(schema.studentCourse.courseId, payment.course),
								),
							)
							.returning();

						return {
							payment: payments[0],
							enrollment: enrollments[0],
						};
					}),
				);
			}

			return await tryAPI(
				"db-core-update-course-payment-query",
				db
					.update(schema.coursePayment)
					.set({
						paidAt: input.paidAt ? new Date(input.paidAt) : undefined,
						transactionId: input.transactionId ?? undefined,
						paymentMethod: input.paymentMethod,
					})
					.where(eq(schema.coursePayment.id, payment.id))
					.returning()
					.then((payments) => ({
						payment: payments[0],
						enrollment,
					})),
			);
		}),
	remove: getRolesProcedure(["admin"])
		.input(
			SelectCoursePaymentSchema.pick({
				id: true,
			}),
		)
		.handler(async ({ input }) => {
			const payment = await tryAPI(
				"db-core-remove-course-payment-get-payment",
				db.query.coursePayment.findFirst({
					where: { id: input.id },
				}),
			);

			if (!payment) throw getError("NOT_FOUND", "Payment not found");

			return await tryAPI(
				"db-core-remove-course-payment-query",
				db.transaction(async (tx) => {
					const payments = await tx
						.delete(schema.coursePayment)
						.where(eq(schema.coursePayment.id, payment.id))
						.returning();

					const enrollments = await tx
						.update(schema.studentCourse)
						.set({
							remaining: Increment(
								schema.studentCourse.remaining,
								payment.amount,
							),
						})
						.where(
							and(
								eq(schema.studentCourse.studentId, payment.studentId),
								eq(schema.studentCourse.courseId, payment.course),
							),
						)
						.returning();

					return {
						payment: payments[0],
						enrollment: enrollments[0] ?? null,
					};
				}),
			);
		}),
};
