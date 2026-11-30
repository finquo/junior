import { sign, verify } from "hono/jwt";

const STREAM_TOKEN_TTL_SECONDS = 60 * 60;
const IAT_SKEW_SECONDS = 30;

type StreamTokenKind = "student" | "admin";

type StreamTokenPayload = {
	kind: StreamTokenKind;
	studentId: string;
	videoId: string;
	iat: number;
	exp: number;
};

type VerifiedStreamToken = {
	kind: StreamTokenKind;
	studentId: string;
	videoId: string;
	expiresAt: number;
};

function getSecret() {
	const secret = process.env.BETTER_AUTH_SECRET;
	if (!secret)
		throw new Error("BETTER_AUTH_SECRET is required for stream tokens");
	return secret;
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
	const now = Math.floor(Date.now() / 1000);
	const payload: StreamTokenPayload = {
		kind,
		studentId,
		videoId,
		iat: now - IAT_SKEW_SECONDS,
		exp: now + STREAM_TOKEN_TTL_SECONDS,
	};

	return sign(payload, getSecret());
}

export async function verifyStreamToken(token: string, videoId: string) {
	const secret = getSecret();

	try {
		const payload = await verify(token, secret, "HS256");
		const expiresAt = Number(payload.exp);

		if (
			(payload.kind !== "student" && payload.kind !== "admin") ||
			typeof payload.studentId !== "string" ||
			!payload.studentId ||
			payload.videoId !== videoId ||
			!Number.isFinite(expiresAt)
		) {
			return null;
		}

		return {
			kind: payload.kind,
			studentId: payload.studentId,
			videoId: payload.videoId,
			expiresAt: expiresAt * 1000,
		} satisfies VerifiedStreamToken;
	} catch {
		return null;
	}
}
