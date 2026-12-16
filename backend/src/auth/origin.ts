export const getRootHost = (domainName = process.env.DOMAIN_NAME) => {
	const host = domainName?.trim().split(":")[0]?.toLowerCase();
	if (!host || host === "localhost" || /^\d+(\.\d+){3}$/.test(host))
		return undefined;

	const parts = host.split(".").filter(Boolean);
	if (parts.length <= 1) return undefined;

	return parts.length > 2 ? parts.slice(-2).join(".") : host;
};

export const getAllowedHosts = () => {
	const allowedHosts = [];
	const rootHost = getRootHost();

	if (process.env.ENVIRONMENT === "production") {
		allowedHosts.push("*.finquo.ai");
		if (rootHost) allowedHosts.push(rootHost, `*.${rootHost}`);
	} else {
		allowedHosts.push(
			"finquo.ai",
			"*.finquo.ai",
			"*.vercel.app",
			"*.cloudfront.net",
		);
		if (rootHost) allowedHosts.push(rootHost, `*.${rootHost}`);
	}

	if (process.env.DOMAIN_NAME) allowedHosts.push(process.env.DOMAIN_NAME);

	if (process.env.TRUSTED_HOST) allowedHosts.push(process.env.TRUSTED_HOST);

	if (process.env.NODE_ENV === "development")
		allowedHosts.push("localhost:4000");

	return [...new Set(allowedHosts)];
};

export const getOrigin = () => {
	const origin = getAllowedHosts().map((h) => `https://${h}`);

	if (process.env.NODE_ENV === "development")
		origin.push("http://localhost:4000");

	return origin;
};
