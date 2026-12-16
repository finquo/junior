import { parse } from "hono/utils/cookie";

export const getMetaRequestData = (req: Request) => {
	const cookie = req.headers.get("cookie") ?? "";

	return {
		fbp: parse(cookie, "_fbp")._fbp,
		fbc: parse(cookie, "_fbc")._fbc,
		clientIp: req.headers.get("x-forwarded-for") ?? undefined,
		clientUa: req.headers.get("user-agent") ?? undefined,
		sourceUrl: req.headers.get("referer") ?? req.url,
	};
};
