import {
	createParser,
	parseAsArrayOf,
	parseAsString,
	parseAsStringLiteral,
} from "nuqs";
import z from "zod";

export const stepParser = parseAsStringLiteral([
	"currency",
	"items",
	"details",
	"confirm",
	"error",
] as const);

const couponValueZod = z.string().trim().toUpperCase();

/** A coupon code the buyer applied. Normalized to uppercase via Zod. */
export const couponParser = createParser({
	parse: (value) => couponValueZod.parse(value),
	serialize: (value) => couponValueZod.parse(value),
}).withDefault("");

export const idsParser = parseAsArrayOf(parseAsString).withDefault([]);
