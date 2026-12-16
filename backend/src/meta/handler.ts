import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
// import { tryAPI } from "utils";
// import { schema } from "@/db";
// import { db } from "@/services";
import { type MetaEventPayload, sendMetaEvent } from ".";
import { getMetaRequestData } from "./request";

export type MetaEventKeys =
	| "get"
	| "InitiateCheckout"
	| "AddToCart"
	| "AddPaymentInfo"
	| "ViewContent"
	| "Lead"
	| "Purchase"
	| "CompleteRegistration"
	| "Search"
	| "AddToWishlist"
	| "StartTrial"
	| "Subscribe"
	| "Contact"
	| "SubmitApplication"
	| "Schedule"
	| "CustomizeProduct"
	| "Donate"
	| "FindLocation";

export type MetaEventEnv = {
	Variables: {
		event?: string;
		metaEventId?: string;
		clientIpAddress?: string;
		clientUserAgent?: string;
		fbp?: string;
		fbc?: string;
		sourceUrl?: string;
	};
};

export const metaEventMiddleware = createMiddleware<MetaEventEnv>(
	async (c, next) => {
		const meta = getMetaRequestData(c.req.raw);
		const event = c.req.param("event");

		c.set("clientIpAddress", meta.clientIp);
		c.set("clientUserAgent", meta.clientUa);
		c.set("fbp", meta.fbp);
		c.set("fbc", meta.fbc);
		c.set("sourceUrl", meta.sourceUrl);
		c.set("event", event);

		await next();

		if (event === "get") return;

		/*
		await tryAPI(
			"meta-event-analytics-upsert",
			db
				.insert(schema.analytics)
				.values({
					event,
					fbp: meta.fbp,
					fbc: meta.fbc,
					metaEventId: c.var.metaEventId,
					clientIp: meta.clientIp,
					clientUa: meta.clientUa,
					sourceUrl: meta.sourceUrl,
				})
				.onConflictDoUpdate({
					target: schema.analytics.fbp,
					set: {
						event,
						...(meta.fbc ? { fbc: meta.fbc } : {}),
						...(c.var.metaEventId ? { metaEventId: c.var.metaEventId } : {}),
						clientIp: meta.clientIp,
						clientUa: meta.clientUa,
						sourceUrl: meta.sourceUrl,
					},
				}),
		);
	 	*/
	},
);

export const metaEventHandler = async (c: Context<MetaEventEnv>) => {
	const event = c.var.event as MetaEventKeys | undefined;
	if (event === "get") {
		return c.json({ pixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID }, 200);
	}

	let payload: MetaEventPayload | undefined;
	if (c.req.method === "POST") {
		payload = await c.req.json<MetaEventPayload>().catch(() => undefined);
	}

	if (!c.var.fbc && payload?.fbclid) {
		c.set("fbc", `fb.1.${Date.now()}.${payload.fbclid}`);
	}

	switch (event) {
		case "InitiateCheckout":
			await sendMetaEvent(c, "InitiateCheckout", payload);
			break;
		case "AddToCart":
			await sendMetaEvent(c, "AddToCart", payload);
			break;
		case "AddPaymentInfo":
			await sendMetaEvent(c, "AddPaymentInfo", payload);
			break;
		case "ViewContent":
			await sendMetaEvent(c, "ViewContent", payload);
			break;
		case "Lead":
			await sendMetaEvent(c, "Lead", payload);
			break;
		case "Purchase":
			await sendMetaEvent(c, "Purchase", payload);
			break;
		case "CompleteRegistration":
			await sendMetaEvent(c, "CompleteRegistration", payload);
			break;
		default:
			return c.notFound();
	}

	return c.json({ ok: true }, 200);
};
