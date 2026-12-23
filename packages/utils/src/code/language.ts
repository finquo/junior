export {
	getLanguage,
	isLanguageCode,
	languageCodes,
	languages,
	searchLanguages,
} from "world-codes/languages";
export {
	getCountryLocales,
	getLanguageLocales,
	getLocale,
	isLocaleCode,
	localeCodes,
	locales,
	searchLocales,
} from "world-codes/locales";
export type {
	Language,
	LanguageCode,
	Locale,
	LocaleCode,
} from "world-codes/type";

import { getLanguage, languageCodes } from "world-codes/languages";
import { getLocale, localeCodes } from "world-codes/locales";
import type { LanguageCode, LocaleCode } from "world-codes/type";
import z from "zod";

export const LocaleZod: z.ZodType<LocaleCode, LocaleCode> = z.lazy(() =>
	z.enum(localeCodes as [LocaleCode, ...LocaleCode[]]),
);

export const LanguageZod: z.ZodType<LanguageCode, LanguageCode> = z.lazy(() =>
	z.enum(languageCodes as [LanguageCode, ...LanguageCode[]]),
);

/** Human-readable name for a locale (`en-IN` -> `English (India)`) or language tag. */
export const getLocaleName = (code: string) =>
	getLocale(code)?.name ?? getLanguage(code)?.name ?? code;

/** Flag emoji for a locale's region (`en-IN` -> `🇮🇳`). */
export const getLocaleFlag = (code: string) =>
	getLocale(code)?.country.flag ?? "";

/** Flag + human-readable name for a locale (`🇮🇳 English (India)`). */
export const formatLocaleLabel = (code: string) => {
	const locale = getLocale(code);
	if (locale) return `${locale.country.flag} ${locale.name}`;
	return getLanguage(code)?.name ?? code;
};
