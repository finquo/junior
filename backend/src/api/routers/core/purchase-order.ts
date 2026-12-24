import { eq } from "drizzle-orm";
import { getCurrency } from "utils";
import z from "zod";
import { getAPI, getError, getRolesProcedure, tryAPI } from "@/api/procedure";
import { findBuyer, findOwnedCourses } from "@/cashfree/buyer";
import { buyerZod, customOrderZod, orderItemZod } from "@/config";
import { OrderStatuses, OrderTypes } from "@/config/payment";
import { schema } from "@/db";
import { SelectPurchaseOrderSchema } from "@/db/zod";
import { db } from "@/services";
import { appOrigin } from "@/utils/app-url";

type CustomItems = z.infer<typeof customOrderZod>["items"];

/** Course and program ids must exist; workshop and custom ids are free text. */
const assertItemsExist = async (items: CustomItems) => {
	const courseIds = items
		.filter((item) => item.type === "course")
		.map((item) => item.id);
	const programIds = items
		.filter((item) => item.type === "program")
		.map((item) => item.id);

	const [courses, programs] = await Promise.all([
		getAPI(
			"db-core-custom-order-courses",
			db.query.course.findMany({
				where: { id: { in: courseIds } },
				columns: { id: true },
			}),
			[],
		),
		getAPI(
			"db-core-custom-order-programs",
			db.query.program.findMany({
				where: { id: { in: programIds } },
				columns: { id: true },
			}),
			[],
		),
	]);

	if (courses.length !== new Set(courseIds).size)
		throw getError("NOT_FOUND", "A selected course was not found");
	if (programs.length !== new Set(programIds).size)
		throw getError("NOT_FOUND", "A selected program was not found");
};

const findEditableCustomOrder = async (id: string) => {
	const order = await tryAPI(
		"db-core-find-custom-order",
		db.query.purchaseOrder.findFirst({ where: { id, type: "custom" } }),
	);

	if (!order) throw getError("NOT_FOUND", "Payment not found");
	if (order.status === "paid")
		throw getError("BAD_REQUEST", "A paid payment can't be changed");

	return order;
};

export const purchaseOrderRouter = {
	list: getRolesProcedure(["admin", "financier"])
		.input(
			z.object({
				status: z.enum(OrderStatuses).optional(),
				type: z.enum(OrderTypes).optional(),
				studentId: z.string().optional(),
				courseId: z.string().optional(),
			}),
		)
		.handler(async ({ input }) => {
			return await getAPI(
				"db-core-list-purchase-orders-query",
				db.query.purchaseOrder.findMany({
					where: {
						status: input.status,
						type: input.type,
						courses:
							input.studentId || input.courseId
								? { studentId: input.studentId, courseId: input.courseId }
								: undefined,
					},
					orderBy: { createdAt: "desc" },
					with: {
						courses: {
							columns: {
								courseId: true,
								amount: true,
								remaining: true,
								currency: true,
							},
							with: {
								courseInfo: { columns: { id: true, name: true, price: true } },
							},
						},
					},
				}),
				[],
			);
		}),
	get: getRolesProcedure(["admin", "financier"])
		.input(SelectPurchaseOrderSchema.pick({ id: true }))
		.handler(async ({ input }) => {
			return await tryAPI(
				"db-core-get-purchase-order-query",
				db.query.purchaseOrder.findFirst({
					where: { id: input.id },
					with: {
						courses: {
							with: {
								courseInfo: true,
								student: { with: { user: true } },
							},
						},
					},
				}),
			);
		}),
	check: getRolesProcedure(["admin", "financier"])
		.input(
			buyerZod
				.pick({ email: true, phoneNumber: true })
				.partial()
				.extend({ items: orderItemZod.array().default([]) }),
		)
		.handler(async ({ input }) => {
			const buyer = await findBuyer(input.email, input.phoneNumber);
			const courseIds = input.items
				.filter((item) => item.type === "course" && !item.complimentary)
				.map((item) => item.id);
			const purchased =
				buyer.user && courseIds.length
					? await findOwnedCourses(buyer.user.id, courseIds)
					: [];

			return {
				accountExists: !!buyer.user,
				matchedBy: buyer.matchedBy,
				conflict: buyer.conflict,
				staff: buyer.staffBy,
				purchased,
			};
		}),
	create: getRolesProcedure(["admin", "financier"])
		.input(customOrderZod)
		.handler(async ({ input, context }) => {
			const buyer = await findBuyer(input.email, input.phoneNumber);

			if (buyer.nonStudent)
				throw getError(
					"BAD_REQUEST",
					"This email or phone number belongs to a staff account",
				);

			await assertItemsExist(input.items);

			const rows = await tryAPI(
				"db-core-create-custom-order",
				db
					.insert(schema.purchaseOrder)
					.values({
						type: "custom",
						createdBy: context.user.id,
						name: input.name,
						email: input.email,
						phoneNumber: input.phoneNumber,
						country: getCurrency(input.currency)?.main ?? "IN",
						currency: input.currency,
						items: input.items.map((item) => ({
							id: item.id,
							type: item.type,
							amount: 0,
							...(item.complimentary ? { complimentary: true } : {}),
						})),
						subtotal: input.amount,
						amount: input.amount,
						expiresAt: input.expiresAt,
					})
					.returning({ id: schema.purchaseOrder.id }),
			);

			const order = rows?.[0];
			if (!order)
				throw getError("INTERNAL_SERVER_ERROR", "Payment not created");

			return {
				id: order.id,
				link: appOrigin(context.req.url, `/payment/custom/${order.id}`),
			};
		}),
	update: getRolesProcedure(["admin", "financier"])
		.input(
			customOrderZod.partial().extend({
				id: z.string(),
				items: orderItemZod.array().optional(),
				expiresAt: z.coerce.date().nullish(),
			}),
		)
		.handler(async ({ input }) => {
			const order = await findEditableCustomOrder(input.id);

			// Cashfree fixed the amount when the payer started paying.
			if (
				order.cfOrderId &&
				((input.amount !== undefined && input.amount !== order.amount) ||
					(input.currency !== undefined && input.currency !== order.currency))
			)
				throw getError(
					"BAD_REQUEST",
					"The amount can't change after the payer started paying",
				);

			const buyer = await findBuyer(
				input.email ?? order.email ?? undefined,
				input.phoneNumber ?? order.phoneNumber ?? undefined,
			);

			if (buyer.nonStudent)
				throw getError(
					"BAD_REQUEST",
					"This email or phone number belongs to a staff account",
				);

			if (input.items) await assertItemsExist(input.items);

			// Moving an expired link's expiry forward opens it again.
			const reopen =
				order.status === "expired" &&
				input.expiresAt !== undefined &&
				(input.expiresAt === null || input.expiresAt > new Date());

			await tryAPI(
				"db-core-update-custom-order",
				db
					.update(schema.purchaseOrder)
					.set({
						name: input.name,
						email: input.email,
						phoneNumber: input.phoneNumber,
						items: input.items?.map((item) => ({
							id: item.id,
							type: item.type,
							amount: 0,
							...(item.complimentary ? { complimentary: true } : {}),
						})),
						amount: input.amount,
						subtotal: input.amount,
						expiresAt: input.expiresAt,
						status: reopen ? "pending" : undefined,
					})
					.where(eq(schema.purchaseOrder.id, order.id)),
			);

			return { id: order.id };
		}),
	delete: getRolesProcedure(["admin", "financier"])
		.input(SelectPurchaseOrderSchema.pick({ id: true }))
		.handler(async ({ input }) => {
			const order = await findEditableCustomOrder(input.id);

			await tryAPI(
				"db-core-delete-custom-order",
				db
					.delete(schema.purchaseOrder)
					.where(eq(schema.purchaseOrder.id, order.id)),
			);

			return { id: order.id };
		}),
};
