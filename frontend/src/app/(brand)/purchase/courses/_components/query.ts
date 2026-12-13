import { parseAsArrayOf, parseAsString, parseAsStringLiteral } from "nuqs";

export const stepParser = parseAsStringLiteral([
	"currency",
	"items",
	"details",
	"confirm",
	"error",
] as const);

export const idsParser = parseAsArrayOf(parseAsString).withDefault([]);
