"use client";

import { cn } from "cn";
import { GlobeIcon } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import {
	type Country,
	type CountryCode,
	countries,
	findCountryByPhone,
	formatPhoneLengths,
	getCountry,
	isPossiblePhone,
	normalizeE164,
	searchCountries,
} from "utils";
import {
	Combobox,
	ComboboxContent,
	ComboboxEmpty,
	ComboboxInput,
	ComboboxItem,
	ComboboxList,
	ComboboxTrigger,
	ComboboxValue,
} from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";

const PHONE_COUNTRIES = countries.filter((c) => c.phones.length > 0);

function FlagEmoji({ flag, name }: { flag?: string; name?: string }) {
	if (!flag) {
		return <GlobeIcon className="size-4 shrink-0 text-muted-foreground" />;
	}
	return (
		<span
			role="img"
			aria-label={name ?? "Flag"}
			className="flex size-4 shrink-0 items-center justify-center text-base leading-none"
		>
			{flag}
		</span>
	);
}

export function PhoneInput({
	className,
	defaultCountry = "IN",
	disabled,
	onChange,
	value = "",
	...props
}: Omit<React.ComponentProps<"input">, "onChange" | "value" | "ref"> & {
	value?: string;
	onChange?: (value: string) => void;
	defaultCountry?: CountryCode;
}) {
	const [countryState, setCountryState] = useState<CountryCode>(
		() =>
			(value ? findCountryByPhone(value)?.country.code : undefined) ??
			defaultCountry,
	);
	const [searchValue, setSearchValue] = useState("");
	const searchInputRef = useRef<HTMLInputElement | null>(null);

	const matched = useMemo(
		() => (value.startsWith("+") ? findCountryByPhone(value) : undefined),
		[value],
	);

	// Keep an explicitly chosen shared-code country (e.g. CA for +1) unless
	// the E.164 calling code in `value` changed to another zone.
	const activeCountryCode: CountryCode = useMemo(() => {
		if (!matched?.national) return countryState;
		const current = getCountry(countryState);
		if (current?.phones.includes(matched.phone.code)) return countryState;
		return matched.country.code;
	}, [countryState, matched]);

	const activeCountry = getCountry(activeCountryCode);
	const activeDial = activeCountry?.phones[0] ?? "91";

	const nationalValue = useMemo(() => {
		if (!value) return "";
		if (!value.startsWith("+")) return value;
		if (matched) return matched.national;
		const prefix = `+${activeDial}`;
		return value.startsWith(prefix)
			? value.slice(prefix.length)
			: value.slice(1);
	}, [value, matched, activeDial]);

	const lengthError = useMemo(() => {
		if (
			!nationalValue.replace(/\D/g, "") ||
			isPossiblePhone(value, activeCountryCode)
		)
			return undefined;
		const lengths = activeCountry?.phoneLengths ?? [];
		return lengths.length
			? `Enter ${formatPhoneLengths(lengths)} for ${activeCountry?.name}`
			: undefined;
	}, [value, nationalValue, activeCountryCode, activeCountry]);

	const filteredCountries = useMemo(() => {
		const raw = searchValue.trim();
		const base = !raw
			? PHONE_COUNTRIES.slice(0, 60)
			: (() => {
					const query = raw.replace(/^\+/, "");
					const byCode = /^\d+$/.test(query)
						? PHONE_COUNTRIES.filter((c) =>
								c.phones.some((code) => code.startsWith(query)),
							)
						: [];
					const byText = searchCountries(raw, { limit: 60 }).filter(
						(c) => c.phones.length > 0,
					);
					const seen = new Set<CountryCode>();
					const combined: Country[] = [];
					for (const item of [...byCode, ...byText]) {
						if (seen.has(item.code)) continue;
						seen.add(item.code);
						combined.push(item);
					}
					return combined;
				})();

		const active = getCountry(activeCountryCode);
		if (active && !base.some((c) => c.code === active.code)) {
			return [active, ...base];
		}
		return base;
	}, [searchValue, activeCountryCode]);

	const comboboxItems = useMemo(
		() =>
			filteredCountries.map((c) => ({
				value: c.code,
				label: c.name,
			})),
		[filteredCountries],
	);

	const handleCountryChange = (nextCode: CountryCode | null) => {
		if (!nextCode) return;
		setCountryState(nextCode);
		const nextDial = getCountry(nextCode)?.phones[0];
		if (!nextDial) return;
		const digits = nationalValue.replace(/\D/g, "");
		if (digits) {
			onChange?.(`+${nextDial}${digits}`);
		} else if (value) {
			onChange?.("");
		}
	};

	const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const raw = e.target.value;
		if (!raw.trim()) {
			onChange?.("");
			return;
		}

		if (raw.trim().startsWith("+") || raw.trim().startsWith("00")) {
			const e164 = normalizeE164(raw);
			if (e164) {
				const found = findCountryByPhone(e164);
				if (found) setCountryState(found.country.code);
				onChange?.(e164);
				return;
			}
		}

		const digits = raw.replace(/\D/g, "");
		if (!digits) {
			onChange?.("");
			return;
		}
		onChange?.(`+${activeDial}${digits}`);
	};

	return (
		<div className="flex w-full min-w-0 flex-col gap-1">
			<div
				className={cn(
					"group/input-group relative flex h-8 w-full min-w-0 items-center rounded-2xl border border-transparent bg-input/50 outline-none transition-[color,box-shadow] duration-200 has-[[data-slot=input-group-control]:focus-visible]:border-ring has-[[data-slot][aria-invalid=true]]:border-destructive has-disabled:opacity-50 has-[[data-slot=input-group-control]:focus-visible]:ring-3 has-[[data-slot=input-group-control]:focus-visible]:ring-ring/30 has-[[data-slot][aria-invalid=true]]:ring-3 has-[[data-slot][aria-invalid=true]]:ring-destructive/20 dark:has-[[data-slot][aria-invalid=true]]:ring-destructive/40",
					className,
				)}
			>
				<Combobox
					items={comboboxItems}
					filter={null}
					value={activeCountryCode}
					onValueChange={handleCountryChange}
					onOpenChange={(open) => {
						if (open) {
							requestAnimationFrame(() => searchInputRef.current?.focus());
							return;
						}
						setSearchValue("");
					}}
				>
					<ComboboxTrigger
						disabled={disabled}
						className="flex h-full shrink-0 cursor-pointer items-center gap-1.5 rounded-s-2xl border-border/60 border-r px-2.5 text-foreground text-xs outline-none disabled:cursor-not-allowed disabled:opacity-50"
					>
						<span className="sr-only">
							<ComboboxValue />
						</span>
						<FlagEmoji flag={activeCountry?.flag} name={activeCountry?.name} />
						<span className="text-muted-foreground">{`+${activeDial}`}</span>
					</ComboboxTrigger>
					<ComboboxContent className="w-72">
						<ComboboxInput
							ref={searchInputRef}
							autoFocus
							showTrigger={false}
							placeholder="e.g. India or +91"
							value={searchValue}
							onChange={(e) => setSearchValue(e.target.value)}
						/>
						<ComboboxEmpty>No country found.</ComboboxEmpty>
						<ComboboxList>
							{filteredCountries.map((country) => (
								<ComboboxItem key={country.code} value={country.code}>
									<FlagEmoji flag={country.flag} name={country.name} />
									<span className="flex-1 truncate">{country.name}</span>
									<span className="text-muted-foreground text-xs">
										{`+${country.phones[0]}`}
									</span>
								</ComboboxItem>
							))}
						</ComboboxList>
					</ComboboxContent>
				</Combobox>
				<Input
					data-slot="input-group-control"
					type="tel"
					inputMode="tel"
					disabled={disabled}
					value={nationalValue}
					aria-invalid={lengthError ? true : undefined}
					onChange={handleInputChange}
					className="h-full flex-1 rounded-none border-0 bg-transparent shadow-none ring-0 focus-visible:border-transparent focus-visible:ring-0 disabled:bg-transparent aria-invalid:border-transparent aria-invalid:ring-0"
					{...props}
				/>
			</div>
			{lengthError && <p className="text-destructive text-xs">{lengthError}</p>}
		</div>
	);
}
