import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
// import { tryAPI } from "utils";
// import { schema } from "@/db";
// import { db } from "@/services";
import { sendMetaEvent } from ".";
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
	switch (c.var.event as MetaEventKeys | undefined) {
		case "get":
			return c.json({ pixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID }, 200);
		case "InitiateCheckout":
			await sendMetaEvent(c, "InitiateCheckout");
			break;
		case "AddToCart":
			await sendMetaEvent(c, "AddToCart");
			break;
		case "AddPaymentInfo":
			await sendMetaEvent(c, "AddPaymentInfo");
			break;
		case "ViewContent":
			await sendMetaEvent(c, "ViewContent");
			break;
		case "Lead":
			await sendMetaEvent(c, "Lead");
			break;
		case "Purchase":
			await sendMetaEvent(c, "Purchase");
			break;
		case "CompleteRegistration":
			await sendMetaEvent(c, "CompleteRegistration");
			break;
		default:
			return c.notFound();
	}

	return c.json({ ok: true }, 200);
};
