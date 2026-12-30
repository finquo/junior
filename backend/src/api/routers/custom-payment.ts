import { eq } from "drizzle-orm";
import z from "zod";
import {
	cashfreeMode,
	createCashfreeOrder,
	getCashfreeOrderSession,
} from "@/cashfree/api";
import { findBuyer } from "@/cashfree/buyer";
import { buyerZod } from "@/config";
import { schema } from "@/db";
import { db } from "@/services";
import { appOrigin } from "@/utils/app-url";
import { getError, publicProcedure, tryAPI } from "../procedure";

const findCustomOrder = async (id: string) => {
	const order = await tryAPI(
		"db-custom-payment-find-order",
		db.query.purchaseOrder.findFirst({ where: { id, type: "custom" } }),
	);

	if (!order) throw getError("NOT_FOUND", "Payment link not found");

	if (
		order.status === "pending" &&
		order.expiresAt &&
		order.expiresAt < new Date()
	) {
		await tryAPI(
			"db-custom-payment-mark-expired",
			db
				.update(schema.purchaseOrder)
				.set({ status: "expired" })
				.where(eq(schema.purchaseOrder.id, order.id)),
		);

		return { ...order, status: "expired" as const };
	}

	return order;
};

export const customPaymentRouter = {
	get: publicProcedure
		.input(z.object({ id: z.string() }))
		.handler(async ({ input }) => {
			const order = await findCustomOrder(input.id);

			const courseIds = order.items
				.filter((item) => item.type === "course")
				.map((item) => item.id);
			const programIds = order.items
				.filter((item) => item.type === "program")
				.map((item) => item.id);

			const [courses, programs] = await Promise.all([
				tryAPI(
					"db-custom-payment-courses",
					db.query.course.findMany({
						where: { id: { in: courseIds } },
						columns: { id: true, name: true, language: true },
					}),
					[],
				),
				tryAPI(
					"db-custom-payment-programs",
					db.query.program.findMany({
						where: { id: { in: programIds } },
						columns: { id: true, name: true },
					}),
					[],
				),
			]);

			const names = new Map([
				...(courses ?? []).map((row) => [row.id, row.name] as const),
				...(programs ?? []).map((row) => [row.id, row.name] as const),
			]);

			return {
				id: order.id,
				status: order.status,
				fulfilled: !!order.fulfilledAt,
				amount: order.amount,
				currency: order.currency,
				expiresAt: order.expiresAt,
				name: order.name,
				email: order.email,
				phoneNumber: order.phoneNumber,
				items: order.items.map((item) => ({
					id: item.id,
					type: item.type,
					complimentary: !!item.complimentary,
					name: names.get(item.id) ?? item.id,
				})),
			};
		}),
	orderStatus: publicProcedure
		.input(z.object({ id: z.string() }))
		.handler(async ({ input }) => {
			const order = await findCustomOrder(input.id);
			const needsAccount = order.items.some(
				(item) => item.type === "course" || item.type === "program",
			);
			const buyer = needsAccount
				? await findBuyer(order.email ?? "", order.phoneNumber ?? "")
				: null;
			const fulfilled = !!order.fulfilledAt;
			const isNew = Boolean(
				fulfilled && buyer?.user && buyer.user.createdAt >= order.createdAt,
			);

			return {
				status: order.status,
				fulfilled,
				needsAccount,
				matchedBy: buyer?.matchedBy ?? null,
				isNew,
				name: order.name ?? "",
				email: order.email ?? "",
				phoneNumber: order.phoneNumber ?? "",
				amount: order.amount,
				currency: order.currency,
				courseIds: order.items
					.filter((item) => item.type === "course")
					.map((item) => item.id),
			};
		}),
	check: publicProcedure
		.input(z.object({ id: z.string() }).extend(buyerZod.partial().shape))
		.handler(async ({ input }) => {
			const order = await findCustomOrder(input.id);

			// Saved details win, same as pay.
			const email = order.email ?? input.email;
			const phoneNumber = order.phoneNumber ?? input.phoneNumber;

			if (!email && !phoneNumber) return { staff: undefined };

			const buyer = await findBuyer(email, phoneNumber);

			return { staff: buyer.staffBy };
		}),
	pay: publicProcedure
		.input(z.object({ id: z.string() }).extend(buyerZod.partial().shape))
		.handler(async ({ input, context }) => {
			const order = await findCustomOrder(input.id);

			if (order.status === "paid")
				throw getError("BAD_REQUEST", "This payment is already done");
			if (order.status === "expired")
				throw getError("BAD_REQUEST", "This payment link has expired");

			// Saved details are never overwritten; only the empty ones are filled.
			const name = order.name ?? input.name;
			const email = order.email ?? input.email;
			const phoneNumber = order.phoneNumber ?? input.phoneNumber;

			if (!name || !email || !phoneNumber)
				throw getError("BAD_REQUEST", "Fill in your details to pay");

			const buyer = await findBuyer(email, phoneNumber);

			if (buyer.nonStudent)
				throw getError(
					"BAD_REQUEST",
					"This email or phone number belongs to a staff account",
				);

			try {
				const session = order.cfOrderId
					? {
							cfOrderId: order.cfOrderId,
							paymentSessionId: await getCashfreeOrderSession(order.id),
						}
					: await createCashfreeOrder({
							orderId: order.id,
							amount: order.amount,
							currency: order.currency,
							returnUrl: appOrigin(
								context.req.url,
								"/payment/custom/status?order_id={order_id}",
							),
							customer: {
								id: phoneNumber.replace(/\D/g, ""),
								name,
								email,
								phoneNumber,
							},
						});

				await tryAPI(
					"db-custom-payment-save-buyer",
					db
						.update(schema.purchaseOrder)
						.set({
							name,
							email,
							phoneNumber,
							status: "pending",
							cfOrderId: session.cfOrderId,
						})
						.where(eq(schema.purchaseOrder.id, order.id)),
				);

				return {
					orderId: order.id,
					paymentSessionId: session.paymentSessionId,
					mode: cashfreeMode(),
				};
			} catch (error) {
				throw getError("BAD_GATEWAY", "Could not start the payment", error);
			}
		}),
};
