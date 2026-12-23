export {
	countries,
	countryCodes,
	getCountry,
	isCountryCode,
	searchCountries,
} from "world-codes/countries";
export type { Country, CountryCode } from "world-codes/type";

import { countries, countryCodes, getCountry } from "world-codes/countries";
import type { CountryCode } from "world-codes/type";
import z from "zod";

export const CountryZod: z.ZodType<CountryCode, CountryCode> = z.lazy(() =>
	z.enum(countryCodes as [CountryCode, ...CountryCode[]]),
);

/** Human-readable country name for an ISO 3166-1 code. */
export const getCountryName = (code: string) => getCountry(code)?.name ?? code;

/** Flag emoji for an ISO 3166-1 code. */
export const getCountryFlag = (code: string) => getCountry(code)?.flag ?? "";

/** Primary ISO 4217 currency code used in a country. */
export const getCountryCurrency = (code: string) =>
	getCountry(code)?.currencies[0];

/**
 * Resolve a free-text country (alpha-2, alpha-3, numeric, or English name)
 * to a `CountryCode`.
 */
export const resolveCountryCode = (
	country?: string | null,
): CountryCode | undefined => {
	if (!country) return undefined;

	const value = country.trim();
	if (!value) return undefined;

	const direct = getCountry(value);
	if (direct) return direct.code;

	const lower = value.toLowerCase();
	return countries.find((c) => c.name.toLowerCase() === lower)?.code;
};
