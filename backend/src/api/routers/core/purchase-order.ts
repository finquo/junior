import z from "zod";
import { getAPI, getRolesProcedure, tryAPI } from "@/api/procedure";
import { OrderStatuses } from "@/config/payment";
import { SelectPurchaseOrderSchema } from "@/db/zod";
import { db } from "@/services";

export const purchaseOrderRouter = {
	list: getRolesProcedure(["admin", "financier"])
		.input(
			z.object({
				status: z.enum(OrderStatuses).optional(),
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
};
