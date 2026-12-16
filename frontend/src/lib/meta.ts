"use client";

import { getServerBaseUrl } from "@/hooks/url";

export type MetaEventName =
	| "InitiateCheckout"
	| "Lead"
	| "AddPaymentInfo"
	| "Purchase"
	| "CompleteRegistration";

export type MetaAttribution = {
	fbclid?: string;
	utm?: {
		source?: string;
		medium?: string;
		campaign?: string;
		content?: string;
		term?: string;
	};
};

export type MetaTrackOptions = {
	eventId?: string;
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

declare global {
	interface Window {
		fbq?: (...args: unknown[]) => void;
	}
}

const ATTRIBUTION_KEY = "finquo_meta_attribution";

function getCookie(name: string): string | undefined {
	if (typeof document === "undefined") return undefined;
	const prefix = `${name}=`;
	const part = document.cookie
		.split("; ")
		.find((entry) => entry.startsWith(prefix));
	return part ? decodeURIComponent(part.slice(prefix.length)) : undefined;
}

export function getMetaAttribution(): MetaAttribution {
	if (typeof window === "undefined") return {};
	try {
		const raw = window.sessionStorage.getItem(ATTRIBUTION_KEY);
		return raw ? (JSON.parse(raw) as MetaAttribution) : {};
	} catch {
		return {};
	}
}

export function captureMetaAttribution(searchParams: URLSearchParams) {
	if (typeof window === "undefined") return;

	const fbclid = searchParams.get("fbclid") || undefined;
	const utm = {
		source: searchParams.get("utm_source") || undefined,
		medium: searchParams.get("utm_medium") || undefined,
		campaign: searchParams.get("utm_campaign") || undefined,
		content: searchParams.get("utm_content") || undefined,
		term: searchParams.get("utm_term") || undefined,
	};

	const hasUtm = Object.values(utm).some(Boolean);
	if (fbclid || hasUtm) {
		const prev = getMetaAttribution();
		const next: MetaAttribution = {
			fbclid: fbclid ?? prev.fbclid,
			utm: hasUtm ? { ...prev.utm, ...utm } : prev.utm,
		};
		try {
			window.sessionStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(next));
		} catch {
			// Ignore storage errors
		}
	}

	if (fbclid && !getCookie("_fbc")) {
		document.cookie = `_fbc=fb.1.${Date.now()}.${encodeURIComponent(fbclid)}; path=/; SameSite=Lax`;
	}
}

/** True when the visitor arrived from a Meta ad or Meta app (_fbc cookie or fbclid). */
export function hasMetaAttribution(): boolean {
	if (typeof window === "undefined") return false;
	return Boolean(getCookie("_fbc") || getMetaAttribution().fbclid);
}

export function trackMetaEvent(
	event: MetaEventName,
	options?: MetaTrackOptions,
) {
	if (typeof window === "undefined") return;

	const eventId = options?.eventId || crypto.randomUUID();
	const attribution = getMetaAttribution();

	const fbqParams: Record<string, unknown> = {};
	if (options?.customData?.value !== undefined)
		fbqParams.value = options.customData.value;
	if (options?.customData?.currency)
		fbqParams.currency = options.customData.currency;
	if (options?.customData?.contentIds?.length) {
		fbqParams.content_ids = options.customData.contentIds;
		fbqParams.content_type = "product";
	}
	if (options?.customData?.orderId)
		fbqParams.order_id = options.customData.orderId;

	window.fbq?.("track", event, fbqParams, { eventID: eventId });

	void fetch(getServerBaseUrl(`/api/meta/events/${event}`), {
		method: "POST",
		credentials: "include",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			eventId,
			fbclid: attribution.fbclid,
			utm: attribution.utm,
			sourceUrl: window.location.href,
			customData: options?.customData,
			userData: options?.userData,
		}),
	}).catch(() => {});
}

export function trackMetaEventOnce(
	storageKey: string,
	event: MetaEventName,
	options?: MetaTrackOptions,
) {
	if (typeof window === "undefined") return;
	try {
		if (window.sessionStorage.getItem(storageKey)) return;
		window.sessionStorage.setItem(storageKey, "1");
	} catch {
		// Proceed if sessionStorage is unavailable
	}
	trackMetaEvent(event, options);
}
