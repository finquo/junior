export {
	getPhone,
	isPhoneCode,
	parsePhone,
	phoneCodes,
	phones,
	searchPhones,
} from "world-codes/phones";
export { findCountryByPhone, isPossiblePhone } from "world-codes/relations";
export type { Phone, PhoneCode } from "world-codes/type";
export { e164Regex, isE164, normalizeE164 } from "world-codes/utils";

import { isPossiblePhone } from "world-codes/relations";
import { e164Regex, normalizeE164 } from "world-codes/utils";
import z from "zod";

/** E.164 international phone number, e.g. `+919876543210`, length-checked against the country's `phoneLengths`. */
export const PhoneNumberZod = z
	.string()
	.trim()
	.regex(e164Regex, "Enter a valid E.164 phone number (e.g. +919876543210)")
	.refine(
		(value) => isPossiblePhone(value),
		"Phone number length is invalid for this country",
	);

/** `[10]` -> `"10 digits"`, `[9, 10]` -> `"9 or 10 digits"`, `[5..15]` -> `"5-15 digits"`. */
export function formatPhoneLengths(lengths: readonly number[]): string {
	const sorted = [...lengths].sort((a, b) => a - b);
	const min = sorted[0];
	const max = sorted[sorted.length - 1];
	if (min === undefined || max === undefined) return "";
	if (min === max) return `${min} digits`;
	if (sorted.length > 2 && max - min + 1 === sorted.length)
		return `${min}-${max} digits`;
	return `${sorted.slice(0, -1).join(", ")} or ${max} digits`;
}

/** Turns user input with `+` or `00` prefix into E.164, leaving invalid input trimmed for validation. */
export const normalizePhoneNumber = (input: string) =>
	normalizeE164(input) ?? input.trim();

/**
 * Returns a WhatsApp `https://wa.me/<number>`
 */
export function getWhatsappLink(phone: string, text?: string): string {
	const cleanNumber = phone.replace(/\D/g, "");

	if (!cleanNumber) return "";

	if (text) {
		return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(text)}` as const;
	}
	return `https://wa.me/${cleanNumber}` as const;
}
