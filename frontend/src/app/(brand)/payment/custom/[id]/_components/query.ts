import { parseAsStringLiteral } from "nuqs";

export const stepParser = parseAsStringLiteral([
	"details",
	"items",
	"confirm",
] as const);
