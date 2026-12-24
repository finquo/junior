import { normalizePhoneNumber, PhoneNumberZod } from "utils";
import z from "zod";
import { AllowedCurrencyZod, OrderItemTypes } from "./payment";

/** Shared by the purchase API and the checkout form, so both validate the same way. */
export const buyerZod = z.object({
	name: z.string().trim().min(2, "Enter your name"),
	email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email")),
	phoneNumber: z.string().transform(normalizePhoneNumber).pipe(PhoneNumberZod),
});

export const purchaseIdsZod = z
	.string()
	.array()
	.min(1, "Select at least one course")
	.transform((ids) => [...new Set(ids)]);

export const orderItemZod = z.object({
	id: z.string().trim().min(1, "Enter an id"),
	type: z.enum(OrderItemTypes),
	complimentary: z.boolean().optional(),
});

/** What a financier fills to create a payment link. Buyer data can be partial or empty. */
export const customOrderZod = z.object({
	items: orderItemZod.array().default([]),
	amount: z.number().int().gt(0, "Enter an amount"),
	currency: AllowedCurrencyZod,
	expiresAt: z.coerce.date().optional(),
	...buyerZod.partial().shape,
});
