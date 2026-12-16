import { createHmac } from "node:crypto";
import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import { tryAPI, trys } from "utils";
import { timingSafeEqual } from "@/zoom/jwt";
import type { CashfreeEventKeys, CashfreeEvents } from "./event";

type Payload<D extends object = Record<string, unknown>> = {
	type: string;
	event_time?: string;
	data?: D;
};

export type CashfreeWebhookEnv<D extends object | undefined = Payload["data"]> =
	{
		Variables: {
			data?: D;
			event: string;
			timestamp?: string;
		};
	};

const MaxAgeMs = 5 * 60 * 1000;

export const cashfreeWebhookMiddleware = createMiddleware<CashfreeWebhookEnv>(
	async (c, next) => {
		const secret = process.env.CASHFREE_SECRET_KEY;
		const timestamp = c.req.header("x-webhook-timestamp");
		const signature = c.req.header("x-webhook-signature");
		const rawBody = await c.req.text();

		if (!timestamp || !signature)
			return c.json({ message: "Unauthorized request." }, 401);

		const hashForVerify = createHmac("sha256", secret)
			.update(timestamp + rawBody)
			.digest("base64");

		if (!timingSafeEqual(signature, hashForVerify))
			return c.json({ message: "Unauthorized request." }, 401);

		const sentAt = Number(timestamp);
		const sentAtMs = sentAt < 1e12 ? sentAt * 1000 : sentAt;

		if (Number.isNaN(sentAtMs) || Math.abs(Date.now() - sentAtMs) > MaxAgeMs)
			return c.json({ message: "Stale request." }, 401);

		const { data: body, error } = trys<Payload>(() => JSON.parse(rawBody));

		if (error) return c.json({ message: "Invalid JSON payload." }, 400);

		if (!body.type) return c.json({ message: "Invalid webhook event." }, 400);

		c.set("data", body.data);
		c.set("event", body.type);
		c.set("timestamp", body.event_time);

		await next();
	},
);

type CashfreeEventHandlers = {
	[K in CashfreeEventKeys]: (
		c: Context<CashfreeWebhookEnv<CashfreeEvents[K]>>,
	) => Promise<void>;
};

export function cashfreeEvents(
	handlers: Partial<CashfreeEventHandlers>,
	hooks?: {
		before?: (c: Context<CashfreeWebhookEnv>) => Promise<void>;
		after?: (c: Context<CashfreeWebhookEnv>) => Promise<void>;
	},
) {
	return async (c: Context<CashfreeWebhookEnv>) => {
		const event = c.get("event");

		if (hooks?.before) await tryAPI("hook-before", hooks.before(c));

		try {
			const handler = handlers[event as CashfreeEventKeys] as
				| ((c: Context<CashfreeWebhookEnv>) => Promise<void>)
				| undefined;

			if (!handler)
				throw new Error(`Event handler is missing for [ ${event} ]`);

			await handler(c);
		} catch (e) {
			console.error(e);
		} finally {
			if (hooks?.after) await tryAPI("hook-after", hooks.after(c));
		}

		return c.json({ message: "Authorized request." }, 200);
	};
}
