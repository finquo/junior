import { normalizePhoneNumber, PhoneNumberZod } from "utils";
import z from "zod";

/** Shared by the purchase API and the checkout form, so both validate the same way. */
export const buyerZod = z.object({
	name: z.string().trim().min(2, "Enter your name"),
	email: z
		.string()
		.trim()
		.toLowerCase()
		.pipe(z.email("Enter a valid email")),
	phoneNumber: z
		.string()
		.transform(normalizePhoneNumber)
		.pipe(PhoneNumberZod),
});

export const purchaseIdsZod = z
	.string()
	.array()
	.min(1, "Select at least one course")
	.transform((ids) => [...new Set(ids)]);
