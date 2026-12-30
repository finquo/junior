import { eq } from "drizzle-orm";
import type { Context } from "hono";
import { formatMoney, tryAPI } from "utils";
import { sendPurchaseEmail } from "@/chat/email";
import { notifyCouponAssets, notifyPurchase } from "@/chat/notify";
import { getCouponAssetFileName } from "@/config/coupon";
import { schema } from "@/db";
import { db } from "@/services";
import { getCouponAssetDownloadURL } from "@/stream/bucket";
import type { CashfreeEvents } from "./event";
import { fulfilOrder } from "./fulfil";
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

	const { order: bought, password } = fulfilled;

	const courseIds = bought.items
		.filter((item) => item.type === "course")
		.map((item) => item.id);
	const programIds = bought.items
		.filter((item) => item.type === "program")
		.map((item) => item.id);

	const [courses, programs] = await Promise.all([
		tryAPI(
			"cashfree-payment-success-find-courses",
			db.query.course.findMany({
				where: { id: { in: courseIds } },
				columns: { name: true },
			}),
			[],
		),
		tryAPI(
			"cashfree-payment-success-find-programs",
			db.query.program.findMany({
				where: { id: { in: programIds } },
				columns: { name: true },
			}),
			[],
		),
	]);

	// Workshop and custom items have no table, so their id is the label.
	const itemNames = [
		...(courses ?? []).map((course) => course.name),
		...(programs ?? []).map((program) => program.name),
		...bought.items
			.filter((item) => item.type === "workshop" || item.type === "custom")
			.map((item) => item.id),
	];
	const amount = formatMoney(bought.amount, bought.currency);
	const credentials = password
		? { email: bought.email ?? "", password }
		: undefined;

	const coupon = bought.couponId
		? await tryAPI(
				"cashfree-payment-success-find-coupon",
				db.query.coupon.findFirst({ where: { id: bought.couponId } }),
			)
		: null;

	// Links last an hour, long enough for Resend and WhatsApp to fetch each file.
	const assets = coupon?.assets.length
		? await Promise.all(
				coupon.assets.map(async (asset) => ({
					title: asset.title,
					description: asset.description,
					fileName: getCouponAssetFileName(asset),
					link: await getCouponAssetDownloadURL(
						asset.key,
						getCouponAssetFileName(asset),
						3600,
					),
				})),
			)
		: [];

	await Promise.allSettled([
		notifyPurchase({
			name: bought.name ?? "",
			phoneNumber: bought.phoneNumber ?? "",
			courses: itemNames,
			amount,
			credentials,
		}),
		sendPurchaseEmail({
			name: bought.name ?? "",
			email: bought.email ?? "",
			courses: itemNames,
			amount,
			credentials,
			coupon: coupon
				? {
						code: coupon.code,
						title: coupon.title,
						description: coupon.description,
						assets,
					}
				: undefined,
		}),
	]);

	if (!coupon || !assets.length) return;

	await notifyCouponAssets({
		name: bought.name ?? "",
		phoneNumber: bought.phoneNumber ?? "",
		code: coupon.code,
		assets,
	});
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
