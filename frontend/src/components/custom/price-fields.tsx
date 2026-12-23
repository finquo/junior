"use client";

import { Trash2Icon } from "lucide-react";
import {
	type CurrencyCode,
	formatMoney,
	getCountry,
	getCurrency,
	getCurrencySymbol,
} from "utils";
import { BadgeGroup } from "@/components/custom/badge-group";
import { CurrencyMultiCombobox } from "@/components/custom/code-combobox";
import { Badge } from "@/components/ui/badge";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldLabel,
	FieldLegend,
	FieldSet,
} from "@/components/ui/field";
import {
	HoverCard,
	HoverCardContent,
	HoverCardTrigger,
} from "@/components/ui/hover-card";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
	InputGroupText,
} from "@/components/ui/input-group";

export function PriceFields({
	legend,
	description,
	namePrefix = "price",
	value,
	onChange,
	onBlur,
	disabled,
	errors,
}: {
	legend: string;
	description: string;
	namePrefix?: string;
	value: Record<string, string>;
	onChange: (next: Record<string, string>) => void;
	onBlur?: () => void;
	disabled?: boolean;
	errors?: ({ message?: string } | undefined)[];
}) {
	const selectedCodes = Object.keys(value) as CurrencyCode[];
	const isInvalid = Boolean(errors?.length);

	const handleCurrenciesChange = (nextCodes: CurrencyCode[]) => {
		const next: Record<string, string> = {};
		for (const code of nextCodes) {
			next[code] = value[code] ?? "";
		}
		onChange(next);
	};

	const removeCurrency = (code: string) => {
		const next = { ...value };
		delete next[code];
		onChange(next);
	};

	return (
		<FieldSet data-invalid={isInvalid}>
			<FieldLegend>{legend}</FieldLegend>
			<FieldDescription>{description}</FieldDescription>
			<div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-3">
				<Field className="min-w-0">
					<CurrencyMultiCombobox
						value={selectedCodes}
						onValueChange={handleCurrenciesChange}
						disabled={disabled}
						className="w-full"
					/>
				</Field>
				{selectedCodes.map((code) => {
					const currency = getCurrency(code);
					const flag = currency?.main
						? (getCountry(currency.main)?.flag ?? "")
						: "";
					const label = currency
						? `${flag ? `${flag} ` : ""}${currency.name} (${currency.code})`
						: code;

					return (
						<Field key={code} className="min-w-0">
							<FieldLabel htmlFor={`${namePrefix}-${code}`}>{label}</FieldLabel>
							<InputGroup>
								<InputGroupAddon align="inline-start">
									<InputGroupText>{getCurrencySymbol(code)}</InputGroupText>
								</InputGroupAddon>
								<InputGroupInput
									id={`${namePrefix}-${code}`}
									name={`${namePrefix}.${code}`}
									type="number"
									min={0}
									placeholder="0"
									value={value[code] ?? ""}
									onBlur={onBlur}
									onChange={(e) =>
										onChange({
											...value,
											[code]: e.target.value,
										})
									}
									disabled={disabled}
								/>
								<InputGroupAddon align="inline-end">
									<InputGroupButton
										variant="ghost"
										size="icon-xs"
										aria-label={`Remove ${code}`}
										onClick={() => removeCurrency(code)}
										disabled={disabled}
									>
										<Trash2Icon />
									</InputGroupButton>
								</InputGroupAddon>
							</InputGroup>
						</Field>
					);
				})}
			</div>
			{isInvalid && <FieldError errors={errors} />}
		</FieldSet>
	);
}

export function PriceBadges({
	price,
}: {
	price?: Partial<Record<CurrencyCode, number>> | null;
}) {
	const entries = Object.entries(price ?? {}).filter(
		(entry): entry is [CurrencyCode, number] => entry[1] !== undefined,
	);
	if (entries.length === 0) return null;

	const visible = entries.slice(0, 5);
	const hidden = entries.slice(5);

	return (
		<BadgeGroup>
			{visible.map(([code, amount]) => (
				<Badge key={code} variant="outline">
					{formatMoney(amount, code)} {code}
				</Badge>
			))}
			{hidden.length > 0 && (
				<HoverCard>
					<HoverCardTrigger asChild>
						<Badge variant="secondary" className="cursor-pointer">
							+{hidden.length} more
						</Badge>
					</HoverCardTrigger>
					<HoverCardContent>
						<BadgeGroup>
							{hidden.map(([code, amount]) => (
								<Badge key={code} variant="outline">
									{formatMoney(amount, code)} {code}
								</Badge>
							))}
						</BadgeGroup>
					</HoverCardContent>
				</HoverCard>
			)}
		</BadgeGroup>
	);
}
