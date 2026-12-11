import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { formatMoney, tryAPI } from "utils";
import { notifyPurchase } from "@/chat/notify";
import { schema } from "@/db";
import { db } from "@/services";
import { appOrigin } from "@/utils/app-url";
import type { CashfreeEvents } from "./event";
import { DefaultPassword, fulfilOrder } from "./fulfil";
import { type CashfreeWebhookEnv, cashfreeEvents } from "./webhook";

const paymentSuccess = async (
	c: Context<CashfreeWebhookEnv<CashfreeEvents["PAYMENT_SUCCESS"]>>,
) => {
	const orderId = c.var.data?.order.order_id;
	const payment = c.var.data?.payment;

	if (!orderId || payment?.payment_status !== "SUCCESS") return;

	const order = await tryAPI(
		"cashfree-payment-success-find-order",
		db.query.purchaseOrder.findFirst({ where: { id: orderId } }),
	);

	if (!order) return;

	if (Number(payment.payment_amount) !== order.amount) {
		console.error("Cashfree amount mismatch", orderId, payment.payment_amount);
		return;
	}

	if (order.status !== "paid") {
		await tryAPI(
			"cashfree-payment-success-update-order",
			db
				.update(schema.purchaseOrder)
				.set({
					status: "paid",
					cfPaymentId: String(payment.cf_payment_id),
					paymentGroup: payment.payment_group,
					bankReference: payment.bank_reference,
					paidAt: new Date(payment.payment_time),
				})
				.where(eq(schema.purchaseOrder.id, orderId)),
		);
	}

	const fulfilled = await fulfilOrder(orderId);
	if (!fulfilled) return;

	const { order: bought, isNew } = fulfilled;

	const courses = await tryAPI(
		"cashfree-payment-success-find-courses",
		db.query.course.findMany({
			where: { id: { in: bought.items.map((item) => item.courseId) } },
			columns: { name: true },
		}),
		[],
	);

	await notifyPurchase({
		name: bought.name,
		phoneNumber: bought.phoneNumber,
		courses: (courses ?? []).map((course) => course.name),
		amount: formatMoney(bought.amount, bought.currency),
		loginLink: appOrigin(c.req.url, "/login"),
		credentials: isNew
			? { email: bought.email, password: DefaultPassword }
			: undefined,
	});
};

export const cashfreeEventHandler = cashfreeEvents(
	{
		PAYMENT_SUCCESS_WEBHOOK: paymentSuccess,
		PAYMENT_SUCCESS: paymentSuccess,
	},
	{
		before: async (c) => {
			console.log(c.var.event, ":", c.var.data);

			await tryAPI(
				"cashfree-webhook-log-insert",
				db.insert(schema.webhookLog).values({
					type: "cashfree",
				key: c.var.event,
					value: c.var.data ?? {},
				}),
			);
		},
	},
);
