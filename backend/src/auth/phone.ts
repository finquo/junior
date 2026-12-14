import { createAuthMiddleware } from "better-auth/api";
import { normalizePhoneNumber } from "utils";

export const normalizePhoneNumberMiddleware = createAuthMiddleware(
	async (ctx) => {
		if (
			ctx.path !== "/phone-number/request-password-reset" &&
			ctx.path !== "/phone-number/reset-password" &&
			ctx.path !== "/phone-number/send-otp" &&
			ctx.path !== "/phone-number/verify" &&
			ctx.path !== "/sign-in/phone-number"
		)
			return;
		if (typeof ctx.body?.phoneNumber !== "string") return;

		return {
			context: {
				body: {
					...ctx.body,
					phoneNumber: normalizePhoneNumber(ctx.body.phoneNumber),
				},
			},
		};
	},
);
