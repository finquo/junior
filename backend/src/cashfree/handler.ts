import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { formatMoney, tryAPI } from "utils";
import { sendPurchaseEmail } from "@/chat/email";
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

	const courseNames = (courses ?? []).map((course) => course.name);
	const amount = formatMoney(bought.amount, bought.currency);
	const loginLink = appOrigin(c.req.url, "/login");
	const credentials = isNew
		? { email: bought.email, password: DefaultPassword }
		: undefined;

	await Promise.allSettled([
		notifyPurchase({
			name: bought.name,
			phoneNumber: bought.phoneNumber,
			courses: courseNames,
			amount,
			loginLink,
			credentials,
		}),
		sendPurchaseEmail({
			name: bought.name,
			email: bought.email,
			courses: courseNames,
			amount,
			loginLink,
			credentials,
		}),
	]);
};

const paymentFailed = async (
	c: Context<CashfreeWebhookEnv<CashfreeEvents["PAYMENT_FAILED"]>>,
) => {
	const orderId = c.var.data?.order.order_id;
	const payment = c.var.data?.payment;

	if (
		!orderId ||
		(payment?.payment_status !== "FAILED" &&
			payment?.payment_status !== "USER_DROPPED")
	)
		return;

	const order = await tryAPI(
		"cashfree-payment-failed-find-order",
		db.query.purchaseOrder.findFirst({
			where: { id: orderId },
			columns: { status: true },
		}),
	);

	if (!order || order.status === "paid") return;

	await tryAPI(
		"cashfree-payment-failed-update-order",
		db
			.update(schema.purchaseOrder)
			.set({
				status: "failed",
				cfPaymentId: String(payment.cf_payment_id),
				paymentGroup: payment.payment_group,
				bankReference: payment.bank_reference,
			})
			.where(eq(schema.purchaseOrder.id, orderId)),
	);
};

const logOnly = async () => {};

export const cashfreeEventHandler = cashfreeEvents(
	{
		PAYMENT_SUCCESS_WEBHOOK: paymentSuccess,
		PAYMENT_SUCCESS: paymentSuccess,
		PAYMENT_FAILED_WEBHOOK: paymentFailed,
		PAYMENT_FAILED: paymentFailed,
		PAYMENT_USER_DROPPED_WEBHOOK: paymentFailed,
		PAYMENT_USER_DROPPED: paymentFailed,
		PAYMENT_CHARGES_WEBHOOK: logOnly,
		PAYMENT_CHARGES: logOnly,
		PAYMENT_PENDING_WEBHOOK: logOnly,
		REFUND_STATUS_WEBHOOK: logOnly,
		SETTLEMENT_STATUS_WEBHOOK: logOnly,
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
