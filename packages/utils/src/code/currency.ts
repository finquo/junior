export {
	currencies,
	currencyCodes,
	getCurrency,
	isCurrencyCode,
	searchCurrencies,
} from "world-codes/currencies";
export type { Currency, CurrencyCode } from "world-codes/type";

import {
	currencies,
	currencyCodes,
	getCurrency,
	isCurrencyCode,
} from "world-codes/currencies";
import type { CurrencyCode } from "world-codes/type";
import z from "zod";

export const CurrencyZod: z.ZodType<CurrencyCode, CurrencyCode> = z.lazy(() =>
	z.enum(currencyCodes as [CurrencyCode, ...CurrencyCode[]]),
);

/** Active fiat currencies suitable for pricing/payment pickers. */
export const fiatCurrencies = currencies.filter((c) => c.type === "fiat");

/** Human-readable currency name for an ISO 4217 code. */
export const getCurrencyName = (code: string) =>
	getCurrency(code)?.name ?? code;

/** Display symbol for an ISO 4217 code. */
export const getCurrencySymbol = (code: string) =>
	getCurrency(code)?.symbol ?? code;

/** Amount with its currency symbol, for example `₹1499`. */
export const formatMoney = (amount: number, currency: string) =>
	`${getCurrencySymbol(currency)}${amount}`;

/**
 * Default fee for a program/course, taken from the price of the given currency.
 * Falls back to the first available price when the currency is unset or missing.
 */
export const resolveDefaultAmount = (
	price: Partial<Record<CurrencyCode, number>>,
	currency?: string | null,
) => {
	if (currency && isCurrencyCode(currency) && price[currency] !== undefined) {
		return price[currency];
	}

	const [first] = Object.values(price);
	return first ?? 0;
};
