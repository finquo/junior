const STREAM_TOKEN_TTL_MS = 60 * 60 * 1000;

type StreamTokenKind = "student" | "admin";

type StreamTokenPayload = {
	kind: StreamTokenKind;
	studentId: string;
	videoId: string;
	expiresAt: number;
};

const encoder = new TextEncoder();

function getSecret() {
	const secret = process.env.BETTER_AUTH_SECRET;
	if (!secret)
		throw new Error("BETTER_AUTH_SECRET is required for stream tokens");
	return secret;
}

function toBase64Url(bytes: Uint8Array) {
	return btoa(String.fromCharCode(...bytes))
		.replace(/\+/g, "-")
		.replace(/\//g, "_")
		.replace(/=+$/, "");
}

function fromBase64Url(value: string) {
	const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
	const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
	return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
}

async function sign(value: string) {
	const key = await crypto.subtle.importKey(
		"raw",
		encoder.encode(getSecret()),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign"],
	);
	const signature = await crypto.subtle.sign(
		"HMAC",
		key,
		encoder.encode(value),
	);

	return toBase64Url(new Uint8Array(signature));
}

function sameSignature(a: string, b: string) {
	if (a.length !== b.length) return false;

	let difference = 0;
	for (let index = 0; index < a.length; index++) {
		difference |= a.charCodeAt(index) ^ b.charCodeAt(index);
	}

	return difference === 0;
}

async function serialize(payload: StreamTokenPayload) {
	return [
		payload.kind,
		payload.studentId,
		payload.videoId,
		String(payload.expiresAt),
	].join(".");
}

export async function createStreamToken({
	kind,
	studentId,
	videoId,
}: {
	kind: StreamTokenKind;
	studentId: string;
	videoId: string;
}) {
	const payload: StreamTokenPayload = {
		kind,
		studentId,
		videoId,
		expiresAt: Date.now() + STREAM_TOKEN_TTL_MS,
	};
	const body = await serialize(payload);

	return `${toBase64Url(encoder.encode(body))}.${await sign(body)}`;
}

export async function verifyStreamToken(token: string, videoId: string) {
	const [encodedBody, signature] = token.split(".");
	if (!encodedBody || !signature) return null;

	const body = new TextDecoder().decode(fromBase64Url(encodedBody));
	if (!sameSignature(signature, await sign(body))) return null;

	const [kind, studentId, tokenVideoId, expiresAt] = body.split(".");
	if (
		(kind !== "student" && kind !== "admin") ||
		!studentId ||
		tokenVideoId !== videoId
	) {
		return null;
	}

	const expires = Number(expiresAt);
	if (!Number.isFinite(expires) || expires <= Date.now()) return null;

	return {
		kind,
		studentId,
		videoId,
		expiresAt: expires,
	} satisfies StreamTokenPayload;
}
