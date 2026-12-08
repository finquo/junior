import { createAuthMiddleware } from "better-auth/api";

/** Turns user input into E.164. A bare 10 digit number is treated as Indian (+91). */
export const normalizePhoneNumber = (input: string) => {
	const digits = input.replace(/\D/g, "");
	if (input.trim().startsWith("+")) return `+${digits}`;

	const local = digits.replace(/^0+/, "");
	return local.length === 10 ? `+91${local}` : `+${local}`;
};

export const normalizePhoneNumberMiddleware = createAuthMiddleware(
	async (ctx) => {
		if (
			ctx.path !== "/phone-number/request-password-reset" &&
			ctx.path !== "/phone-number/reset-password" &&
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
