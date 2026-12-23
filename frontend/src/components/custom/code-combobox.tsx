"use client";

import { cn } from "cn";
import { PlusIcon } from "lucide-react";
import * as React from "react";
import {
	type Country,
	type CountryCode,
	type Currency,
	type CurrencyCode,
	countries,
	fiatCurrencies,
	formatLocaleLabel,
	getCountry,
	getCurrency,
	getLocale,
	type Locale,
	type LocaleCode,
	locales,
	searchCountries,
	searchCurrencies,
	searchLocales,
} from "utils";
import { Button } from "@/components/ui/button";
import {
	Combobox,
	ComboboxChip,
	ComboboxChips,
	ComboboxChipsInput,
	ComboboxContent,
	ComboboxEmpty,
	ComboboxInput,
	ComboboxItem,
	ComboboxList,
	ComboboxTrigger,
	ComboboxValue,
	useComboboxAnchor,
} from "@/components/ui/combobox";

const SEARCH_LIMIT = 60;

function mergeSelected<T extends { code: string }>(
	results: T[],
	selected: readonly string[],
	resolve: (code: string) => T | undefined,
): T[] {
	const seen = new Set(results.map((item) => item.code));
	const extras: T[] = [];
	for (const code of selected) {
		if (seen.has(code)) continue;
		const found = resolve(code);
		if (found) {
			seen.add(code);
			extras.push(found);
		}
	}
	return [...extras, ...results];
}

export function CountryCombobox({
	id,
	value,
	onValueChange,
	disabled,
	className,
	placeholder = "Select country",
}: {
	id?: string;
	value?: CountryCode | null;
	onValueChange: (val: CountryCode) => void;
	disabled?: boolean;
	className?: string;
	placeholder?: string;
}) {
	const [query, setQuery] = React.useState("");

	const filtered: Country[] = React.useMemo(() => {
		const trimmed = query.trim();
		const results = trimmed
			? searchCountries(trimmed, { limit: SEARCH_LIMIT })
			: countries.slice(0, SEARCH_LIMIT);
		return mergeSelected(results, value ? [value] : [], getCountry);
	}, [query, value]);

	const items = React.useMemo(
		() => filtered.map((c) => ({ value: c.code, label: c.name })),
		[filtered],
	);

	const selected = value ? getCountry(value) : undefined;

	return (
		<Combobox
			items={items}
			filter={null}
			value={value ?? null}
			onValueChange={(next) => {
				if (next) onValueChange(next as CountryCode);
			}}
			onOpenChange={(open) => {
				if (!open) setQuery("");
			}}
		>
			<ComboboxTrigger
				render={
					<Button
						id={id}
						type="button"
						variant="outline"
						disabled={disabled}
						className={cn(
							"w-full min-w-[200px] justify-between font-normal",
							className,
						)}
					/>
				}
			>
				<span className="truncate">
					{selected ? `${selected.flag} ${selected.name}` : placeholder}
				</span>
			</ComboboxTrigger>
			<ComboboxContent className="w-72">
				<ComboboxInput
					showTrigger={false}
					placeholder="Search country..."
					value={query}
					onChange={(e) => setQuery(e.target.value)}
				/>
				<ComboboxEmpty>No country found.</ComboboxEmpty>
				<ComboboxList>
					{filtered.map((country) => (
						<ComboboxItem key={country.code} value={country.code}>
							<span>{country.flag}</span>
							<span className="flex-1 truncate">{country.name}</span>
							<span className="text-muted-foreground text-xs">
								{country.code}
							</span>
						</ComboboxItem>
					))}
				</ComboboxList>
			</ComboboxContent>
		</Combobox>
	);
}

export function CurrencyCombobox({
	id,
	value,
	onValueChange,
	options,
	disabled,
	className,
	placeholder = "Select currency",
}: {
	id?: string;
	value?: CurrencyCode | null;
	onValueChange: (val: CurrencyCode) => void;
	options?: readonly CurrencyCode[];
	disabled?: boolean;
	className?: string;
	placeholder?: string;
}) {
	const [query, setQuery] = React.useState("");

	const pool = React.useMemo(() => {
		if (!options) return fiatCurrencies;
		const allowed = new Set(options);
		return fiatCurrencies.filter((c) => allowed.has(c.code));
	}, [options]);

	const filtered: Currency[] = React.useMemo(() => {
		const trimmed = query.trim();
		const allowed = new Set(pool.map((c) => c.code));
		const results = trimmed
			? searchCurrencies(trimmed, { limit: SEARCH_LIMIT }).filter((c) =>
					allowed.has(c.code),
				)
			: pool.slice(0, SEARCH_LIMIT);
		return mergeSelected(results, value ? [value] : [], getCurrency);
	}, [pool, query, value]);

	const items = React.useMemo(
		() => filtered.map((c) => ({ value: c.code, label: c.name })),
		[filtered],
	);

	const selected = value ? getCurrency(value) : undefined;
	const selectedFlag = selected?.main
		? (getCountry(selected.main)?.flag ?? "")
		: "";

	return (
		<Combobox
			items={items}
			filter={null}
			value={value ?? null}
			onValueChange={(next) => {
				if (next) onValueChange(next as CurrencyCode);
			}}
			onOpenChange={(open) => {
				if (!open) setQuery("");
			}}
		>
			<ComboboxTrigger
				render={
					<Button
						id={id}
						type="button"
						variant="outline"
						disabled={disabled}
						className={cn(
							"w-full min-w-[200px] justify-between font-normal",
							className,
						)}
					/>
				}
			>
				<span className="truncate">
					{selected
						? `${selectedFlag ? `${selectedFlag} ` : ""}${selected.code} — ${selected.name} (${selected.symbol})`
						: placeholder}
				</span>
			</ComboboxTrigger>
			<ComboboxContent className="w-80">
				<ComboboxInput
					showTrigger={false}
					placeholder="Search currency..."
					value={query}
					onChange={(e) => setQuery(e.target.value)}
				/>
				<ComboboxEmpty>No currency found.</ComboboxEmpty>
				<ComboboxList>
					{filtered.map((currency) => {
						const flag = currency.main
							? (getCountry(currency.main)?.flag ?? "")
							: "";
						return (
							<ComboboxItem key={currency.code} value={currency.code}>
								{flag && <span>{flag}</span>}
								<span className="font-medium text-xs">{currency.code}</span>
								<span className="flex-1 truncate">{currency.name}</span>
								<span className="text-muted-foreground text-xs">
									{currency.symbol}
								</span>
							</ComboboxItem>
						);
					})}
				</ComboboxList>
			</ComboboxContent>
		</Combobox>
	);
}

export function CurrencyMultiCombobox({
	id,
	value,
	onValueChange,
	disabled,
	className,
	buttonLabel = "Select Currencies",
}: {
	id?: string;
	value: CurrencyCode[];
	onValueChange: (next: CurrencyCode[]) => void;
	disabled?: boolean;
	className?: string;
	buttonLabel?: string;
}) {
	const [query, setQuery] = React.useState("");

	const filtered = React.useMemo(() => {
		const trimmed = query.trim();
		const results = trimmed
			? searchCurrencies(trimmed, { limit: SEARCH_LIMIT }).filter(
					(c) => c.type === "fiat",
				)
			: fiatCurrencies.slice(0, SEARCH_LIMIT);
		return mergeSelected(results, value, getCurrency);
	}, [query, value]);

	const items = React.useMemo(
		() => filtered.map((c) => ({ value: c.code, label: c.name })),
		[filtered],
	);

	return (
		<Combobox
			multiple
			items={items}
			filter={null}
			value={value}
			onValueChange={(next) => onValueChange(next as CurrencyCode[])}
			onOpenChange={(open) => {
				if (!open) setQuery("");
			}}
		>
			<ComboboxTrigger
				render={
					<Button
						id={id}
						type="button"
						variant="outline"
						disabled={disabled}
						className={cn("w-fit justify-between", className)}
					/>
				}
			>
				<PlusIcon />
				<span className="truncate">
					{value.length > 0 ? `${buttonLabel} (${value.length})` : buttonLabel}
				</span>
			</ComboboxTrigger>
			<ComboboxContent className="w-80">
				<ComboboxInput
					showTrigger={false}
					placeholder="Search currency..."
					value={query}
					onChange={(e) => setQuery(e.target.value)}
				/>
				<ComboboxEmpty>No currency found.</ComboboxEmpty>
				<ComboboxList>
					{filtered.map((currency) => {
						const flag = currency.main
							? (getCountry(currency.main)?.flag ?? "")
							: "";
						return (
							<ComboboxItem key={currency.code} value={currency.code}>
								{flag && <span>{flag}</span>}
								<span className="font-medium text-xs">{currency.code}</span>
								<span className="flex-1 truncate">{currency.name}</span>
								<span className="text-muted-foreground text-xs">
									{currency.symbol}
								</span>
							</ComboboxItem>
						);
					})}
				</ComboboxList>
			</ComboboxContent>
		</Combobox>
	);
}

export function LocaleCombobox({
	id,
	value,
	onValueChange,
	disabled,
	className,
	placeholder = "Select language",
}: {
	id?: string;
	value?: LocaleCode | null;
	onValueChange: (val: LocaleCode) => void;
	disabled?: boolean;
	className?: string;
	placeholder?: string;
}) {
	const [query, setQuery] = React.useState("");

	const filtered: Locale[] = React.useMemo(() => {
		const trimmed = query.trim();
		const results = trimmed
			? searchLocales(trimmed, { limit: SEARCH_LIMIT })
			: locales.slice(0, SEARCH_LIMIT);
		return mergeSelected(results, value ? [value] : [], getLocale);
	}, [query, value]);

	const items = React.useMemo(
		() => filtered.map((l) => ({ value: l.code, label: l.name })),
		[filtered],
	);

	return (
		<Combobox
			items={items}
			filter={null}
			value={value ?? null}
			onValueChange={(next) => {
				if (next) onValueChange(next as LocaleCode);
			}}
			onOpenChange={(open) => {
				if (!open) setQuery("");
			}}
		>
			<ComboboxTrigger
				render={
					<Button
						id={id}
						type="button"
						variant="outline"
						disabled={disabled}
						className={cn(
							"w-full min-w-[200px] justify-between font-normal",
							className,
						)}
					/>
				}
			>
				<span className="truncate">
					{value ? formatLocaleLabel(value) : placeholder}
				</span>
			</ComboboxTrigger>
			<ComboboxContent className="w-80">
				<ComboboxInput
					showTrigger={false}
					placeholder="Search language..."
					value={query}
					onChange={(e) => setQuery(e.target.value)}
				/>
				<ComboboxEmpty>No language found.</ComboboxEmpty>
				<ComboboxList>
					{filtered.map((locale) => (
						<ComboboxItem key={locale.code} value={locale.code}>
							<span>{locale.country.flag}</span>
							<span className="flex-1 truncate">{locale.name}</span>
							<span className="text-muted-foreground text-xs">
								{locale.code}
							</span>
						</ComboboxItem>
					))}
				</ComboboxList>
			</ComboboxContent>
		</Combobox>
	);
}

export function LocaleMultiCombobox({
	id,
	value,
	onValueChange,
	disabled,
	mode = "chips",
	className,
	buttonLabel = "Select Languages",
	placeholder = "Select languages...",
}: {
	id?: string;
	value: LocaleCode[];
	onValueChange: (next: LocaleCode[]) => void;
	disabled?: boolean;
	mode?: "button" | "chips";
	className?: string;
	buttonLabel?: string;
	placeholder?: string;
}) {
	const anchor = useComboboxAnchor();
	const [query, setQuery] = React.useState("");

	const filtered: Locale[] = React.useMemo(() => {
		const trimmed = query.trim();
		const results = trimmed
			? searchLocales(trimmed, { limit: SEARCH_LIMIT })
			: locales.slice(0, SEARCH_LIMIT);
		return mergeSelected(results, value, getLocale);
	}, [query, value]);

	const items = React.useMemo(
		() => filtered.map((l) => ({ value: l.code, label: l.name })),
		[filtered],
	);

	if (mode === "button") {
		return (
			<Combobox
				multiple
				items={items}
				filter={null}
				value={value}
				onValueChange={(next) => onValueChange(next as LocaleCode[])}
				onOpenChange={(open) => {
					if (!open) setQuery("");
				}}
			>
				<ComboboxTrigger
					render={
						<Button
							id={id}
							type="button"
							variant="outline"
							disabled={disabled}
							className={cn("w-fit justify-between", className)}
						/>
					}
				>
					<PlusIcon />
					<span className="truncate">
						{value.length > 0
							? `${buttonLabel} (${value.length})`
							: buttonLabel}
					</span>
				</ComboboxTrigger>
				<ComboboxContent className="w-80">
					<ComboboxInput
						showTrigger={false}
						placeholder="Search language..."
						value={query}
						onChange={(e) => setQuery(e.target.value)}
					/>
					<ComboboxEmpty>No language found.</ComboboxEmpty>
					<ComboboxList>
						{filtered.map((locale) => (
							<ComboboxItem key={locale.code} value={locale.code}>
								<span>{locale.country.flag}</span>
								<span className="flex-1 truncate">{locale.name}</span>
								<span className="text-muted-foreground text-xs">
									{locale.code}
								</span>
							</ComboboxItem>
						))}
					</ComboboxList>
				</ComboboxContent>
			</Combobox>
		);
	}

	return (
		<Combobox
			multiple
			autoHighlight
			items={items}
			filter={null}
			inputValue={query}
			onInputValueChange={setQuery}
			value={value}
			onValueChange={(next) => onValueChange(next as LocaleCode[])}
			onOpenChange={(open) => {
				if (!open) setQuery("");
			}}
		>
			<ComboboxChips
				ref={anchor}
				className={cn("w-full min-w-[200px]", className)}
			>
				<ComboboxValue>
					{(values: string[]) => (
						<React.Fragment>
							{values.map((code) => (
								<ComboboxChip key={code}>
									<span>{formatLocaleLabel(code)}</span>
								</ComboboxChip>
							))}
							<ComboboxChipsInput
								id={id}
								disabled={disabled}
								placeholder={values.length === 0 ? placeholder : ""}
							/>
						</React.Fragment>
					)}
				</ComboboxValue>
			</ComboboxChips>
			<ComboboxContent anchor={anchor} className="max-h-72">
				<ComboboxEmpty>No language found.</ComboboxEmpty>
				<ComboboxList>
					{filtered.map((locale) => (
						<ComboboxItem key={locale.code} value={locale.code}>
							<span>{locale.country.flag}</span>
							<span className="flex-1 truncate">{locale.name}</span>
							<span className="text-muted-foreground text-xs">
								{locale.code}
							</span>
						</ComboboxItem>
					))}
				</ComboboxList>
			</ComboboxContent>
		</Combobox>
	);
}
