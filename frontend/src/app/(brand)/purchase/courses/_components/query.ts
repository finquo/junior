import { parseAsArrayOf, parseAsString, parseAsStringLiteral } from "nuqs";

export const stepParser = parseAsStringLiteral([
	"currency",
	"items",
	"details",
	"confirm",
	"error",
] as const);

/** A coupon code the buyer applied. Only set after the server accepted it. */
export const couponParser = parseAsString.withDefault("");

export const idsParser = parseAsArrayOf(parseAsString).withDefault([]);
