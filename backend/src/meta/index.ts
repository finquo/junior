import { randomUUID } from "node:crypto";
import {
	EventRequest,
	FacebookAdsApi,
	ServerEvent,
	UserData,
} from "facebook-nodejs-business-sdk";
import type { Context } from "hono";
import { tryAPI } from "utils";
import type { MetaEventEnv, MetaEventKeys } from "./handler";

export const metaApi = FacebookAdsApi.init(process.env.META_CAPI_ACCESS_TOKEN);

export const sendMetaEvent = async (
	c: Context<MetaEventEnv>,
	eventName: MetaEventKeys,
) => {
	const eventId = randomUUID();
	c.set("metaEventId", eventId);

	const userData = new UserData();
	if (c.var.clientIpAddress) userData.setClientIpAddress(c.var.clientIpAddress);
	if (c.var.clientUserAgent) userData.setClientUserAgent(c.var.clientUserAgent);
	if (c.var.fbp) userData.setFbp(c.var.fbp);
	if (c.var.fbc) userData.setFbc(c.var.fbc);

	const serverEvent = new ServerEvent()
		.setEventName(eventName)
		.setEventTime(Math.floor(Date.now() / 1000))
		.setEventId(eventId)
		.setActionSource("website")
		.setUserData(userData);

	if (c.var.sourceUrl) serverEvent.setEventSourceUrl(c.var.sourceUrl);

	const request = new EventRequest(
		process.env.META_CAPI_ACCESS_TOKEN,
		process.env.NEXT_PUBLIC_META_PIXEL_ID,
	).setEvents([serverEvent]);

	if (process.env.META_TEST_EVENT_CODE) {
		request.setTestEventCode(process.env.META_TEST_EVENT_CODE);
	}

	return tryAPI(`meta-capi-${eventName}`, request.execute());
};
