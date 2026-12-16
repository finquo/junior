import { randomUUID } from "node:crypto";
import {
	CustomData,
	EventRequest,
	FacebookAdsApi,
	ServerEvent,
	UserData,
} from "facebook-nodejs-business-sdk";
import type { Context } from "hono";
import { tryAPI } from "utils";
import type { MetaEventEnv, MetaEventKeys } from "./handler";

export const metaApi = FacebookAdsApi.init(process.env.META_CAPI_ACCESS_TOKEN);

export type MetaEventPayload = {
	eventId?: string;
	fbclid?: string;
	sourceUrl?: string;
	utm?: {
		source?: string;
		medium?: string;
		campaign?: string;
		content?: string;
		term?: string;
	};
	customData?: {
		value?: number;
		currency?: string;
		contentIds?: string[];
		orderId?: string;
	};
	userData?: {
		email?: string;
		phone?: string;
		name?: string;
	};
};

export const sendMetaEvent = async (
	c: Context<MetaEventEnv>,
	eventName: MetaEventKeys,
	payload?: MetaEventPayload,
) => {
	const eventId = payload?.eventId || randomUUID();
	c.set("metaEventId", eventId);

	const userData = new UserData();
	if (c.var.clientIpAddress) userData.setClientIpAddress(c.var.clientIpAddress);
	if (c.var.clientUserAgent) userData.setClientUserAgent(c.var.clientUserAgent);
	if (c.var.fbp) userData.setFbp(c.var.fbp);
	if (c.var.fbc) userData.setFbc(c.var.fbc);
	if (payload?.userData?.email) userData.setEmail(payload.userData.email);
	if (payload?.userData?.phone) userData.setPhone(payload.userData.phone);
	if (payload?.userData?.name) {
		const [firstName] = payload.userData.name.trim().split(/\s+/);
		if (firstName) userData.setFirstName(firstName);
	}

	const serverEvent = new ServerEvent()
		.setEventName(eventName)
		.setEventTime(Math.floor(Date.now() / 1000))
		.setEventId(eventId)
		.setActionSource("website")
		.setUserData(userData);

	const sourceUrl = payload?.sourceUrl || c.var.sourceUrl;
	if (sourceUrl) serverEvent.setEventSourceUrl(sourceUrl);

	if (payload?.customData || payload?.utm) {
		const customData = new CustomData();
		if (payload.customData?.value !== undefined)
			customData.setValue(payload.customData.value);
		if (payload.customData?.currency)
			customData.setCurrency(payload.customData.currency);
		if (payload.customData?.contentIds?.length) {
			customData.setContentIds(payload.customData.contentIds);
			customData.setContentType("product");
		}
		if (payload.customData?.orderId)
			customData.setOrderId(payload.customData.orderId);
		if (payload.utm) {
			const props = Object.fromEntries(
				Object.entries(payload.utm).filter(([, v]) => Boolean(v)),
			);
			if (Object.keys(props).length > 0) {
				customData.setCustomProperties(props);
			}
		}
		serverEvent.setCustomData(customData);
	}

	const request = new EventRequest(
		process.env.META_CAPI_ACCESS_TOKEN,
		process.env.NEXT_PUBLIC_META_PIXEL_ID,
	).setEvents([serverEvent]);

	if (process.env.META_TEST_EVENT_CODE) {
		request.setTestEventCode(process.env.META_TEST_EVENT_CODE);
	}

	return tryAPI(`meta-capi-${eventName}`, request.execute());
};
