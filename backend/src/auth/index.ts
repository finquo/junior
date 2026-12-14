import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { betterAuth } from "better-auth";
import { admin as adminPlugin, phoneNumber } from "better-auth/plugins";
import { sendLoginOtpEmail, sendPasswordResetOtpEmail } from "@/chat/email";
import { OtpTemplate } from "@/chat/template/otp";
import type { Database } from "@/db";
import * as schema from "@/db/schema/auth";
import { getAllowedHosts } from "./origin";
import { ac, roles } from "./permissions";
import { normalizePhoneNumberMiddleware } from "./phone";

export * from "./permissions";

const protocol = process.env.NODE_ENV === "development" ? "http" : "https";

export function createAuth(db: Database) {
	return betterAuth({
		appName: "Finquo Junior",
		secret: process.env.BETTER_AUTH_SECRET,
		baseURL: process.env.DOMAIN_NAME
			? `${protocol}://${process.env.DOMAIN_NAME}`
			: {
					allowedHosts: getAllowedHosts(),
					protocol,
				},
		emailAndPassword: {
			enabled: true,
			disableSignUp: false,
		},
		database: drizzleAdapter(db, {
			provider: "pg",
			schema,
			transaction: true,
		}),
		authCookie: { name: "auth-session" },
		onAPIError: {
			errorURL: "/error",
			onError: (error) => {
				console.error("Auth Error:", error);
			},
		},
		logger: {
			level: "debug",
		},
		advanced: {
			cookiePrefix: "finquo-auth",
			defaultCookieAttributes: {
				sameSite: "none",
				secure: true,
				httpOnly: true,
			},
		},
		session: {
			cookieCache: {
				enabled: true,
			},
		},
		hooks: {
			before: normalizePhoneNumberMiddleware,
		},
		plugins: [
			adminPlugin({
				defaultRole: "user",
				ac,
				roles,
			}),
			phoneNumber({
				sendOTP: async ({ phoneNumber, code }) => {
					const user = await db.query.user
						.findFirst({
							where: { phoneNumber },
							columns: { email: true },
						})
						.catch((error) => {
							console.error("[login-otp-user]", error);
							return null;
						});

					await Promise.allSettled([
						OtpTemplate(phoneNumber.replace(/\D/g, ""), code).catch((error) => {
							console.error("[login-otp-whatsapp]", error);
						}),
						user?.email
							? sendLoginOtpEmail({ email: user.email, code })
							: Promise.resolve(),
					]);
				},
				sendPasswordResetOTP: async ({ phoneNumber, code }) => {
					const user = await db.query.user
						.findFirst({
							where: { phoneNumber },
							columns: { email: true },
						})
						.catch((error) => {
							console.error("[password-reset-otp-user]", error);
							return null;
						});

					await Promise.allSettled([
						OtpTemplate(phoneNumber.replace(/\D/g, ""), code).catch((error) => {
							console.error("[password-reset-otp-whatsapp]", error);
						}),
						user?.email
							? sendPasswordResetOtpEmail({ email: user.email, code })
							: Promise.resolve(),
					]);
				},
			}),
		],
	});
}

export type AUTH = ReturnType<typeof createAuth>;
export type USER = typeof schema.user.$inferSelect;
export type SESSION = {
	session: AUTH["$Infer"]["Session"]["session"];
	user: USER;
};
