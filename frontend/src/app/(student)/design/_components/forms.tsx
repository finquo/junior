"use client";

import {
	CountryCombobox,
	LocaleMultiCombobox,
} from "design/custom/code-combobox";
import { CurrencySelect } from "design/reui/currency-select";
import { PhoneInput } from "design/reui/phone-input";
import { Button } from "design/ui/button";
import { Checkbox } from "design/ui/checkbox";
import {
	Combobox,
	ComboboxContent,
	ComboboxEmpty,
	ComboboxInput,
	ComboboxItem,
	ComboboxList,
	ComboboxTrigger,
	ComboboxValue,
} from "design/ui/combobox";
import { Field, FieldDescription, FieldLabel } from "design/ui/field";
import { Input } from "design/ui/input";
import {
	InputOTP,
	InputOTPGroup,
	InputOTPSeparator,
	InputOTPSlot,
} from "design/ui/input-otp";
import { Label } from "design/ui/label";
import { NativeSelect, NativeSelectOption } from "design/ui/native-select";
import { RadioGroup, RadioGroupItem } from "design/ui/radio-group";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "design/ui/select";
import { Slider } from "design/ui/slider";
import { Switch } from "design/ui/switch";
import { Textarea } from "design/ui/textarea";
import { useState } from "react";
import type { CountryCode, LocaleCode } from "utils";
import { Row, Section } from "./section";

const FRUITS = [
	{ value: "apple", label: "Apple" },
	{ value: "banana", label: "Banana" },
	{ value: "mango", label: "Mango" },
];

export function Forms() {
	const [currency, setCurrency] = useState("INR");
	const [payoutCurrency, setPayoutCurrency] = useState("USD");
	const [country, setCountry] = useState<CountryCode>("IN");
	const [languages, setLanguages] = useState<LocaleCode[]>(["en-IN", "ml-IN"]);

	return (
		<Section title="Forms">
			<div className="grid gap-4 md:grid-cols-2">
				<Field>
					<FieldLabel htmlFor="design-name">Name</FieldLabel>
					<Input id="design-name" placeholder="Your name" />
					<FieldDescription>What should we call you?</FieldDescription>
				</Field>
				<Field>
					<FieldLabel htmlFor="design-about">About you</FieldLabel>
					<Textarea id="design-about" placeholder="I like..." />
				</Field>
				<Field>
					<FieldLabel htmlFor="design-phone">Phone</FieldLabel>
					<PhoneInput
						id="design-phone"
						defaultCountry="IN"
						placeholder="Enter phone number"
					/>
				</Field>
				<Field>
					<FieldLabel htmlFor="design-currency">Currency</FieldLabel>
					<CurrencySelect
						id="design-currency"
						value={currency}
						onChange={setCurrency}
					/>
					<FieldDescription>
						ISO 4217 code, searchable by name, code or symbol.
					</FieldDescription>
				</Field>
				<Field>
					<FieldLabel htmlFor="design-payout-currency">
						Payout currency
					</FieldLabel>
					<CurrencySelect
						id="design-payout-currency"
						value={payoutCurrency}
						onChange={setPayoutCurrency}
						options={["INR", "USD", "EUR", "GBP"]}
					/>
					<FieldDescription>
						Filtered with an `options` array of codes.
					</FieldDescription>
				</Field>
			</div>
			<Row>
				<Label className="flex items-center gap-2">
					<Checkbox defaultChecked />
					Remember me
				</Label>
				<Label className="flex items-center gap-2">
					<Switch defaultChecked />
					Sounds on
				</Label>
				<RadioGroup defaultValue="easy" className="flex gap-4">
					<Label className="flex items-center gap-2">
						<RadioGroupItem value="easy" />
						Easy
					</Label>
					<Label className="flex items-center gap-2">
						<RadioGroupItem value="hard" />
						Hard
					</Label>
				</RadioGroup>
			</Row>
			<Slider defaultValue={[40]} max={100} className="max-w-sm" />
			<Row>
				<Combobox items={FRUITS} defaultValue="apple">
					<ComboboxTrigger
						render={
							<Button
								variant="neutralNoShadow"
								className="w-48 justify-between"
							/>
						}
					>
						<ComboboxValue placeholder="Select fruit..." />
					</ComboboxTrigger>
					<ComboboxContent>
						<ComboboxInput placeholder="Search fruit..." />
						<ComboboxList>
							<ComboboxEmpty>No fruit found.</ComboboxEmpty>
							{FRUITS.map((fruit) => (
								<ComboboxItem key={fruit.value} value={fruit.value}>
									{fruit.label}
								</ComboboxItem>
							))}
						</ComboboxList>
					</ComboboxContent>
				</Combobox>
				<Select items={FRUITS} defaultValue="apple">
					<SelectTrigger className="w-48">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{FRUITS.map((fruit) => (
							<SelectItem key={fruit.value} value={fruit.value}>
								{fruit.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
				<NativeSelect defaultValue="banana" className="w-48">
					{FRUITS.map((fruit) => (
						<NativeSelectOption key={fruit.value} value={fruit.value}>
							{fruit.label}
						</NativeSelectOption>
					))}
				</NativeSelect>
				<InputOTP maxLength={6}>
					<InputOTPGroup>
						<InputOTPSlot index={0} />
						<InputOTPSlot index={1} />
						<InputOTPSlot index={2} />
					</InputOTPGroup>
					<InputOTPSeparator />
					<InputOTPGroup>
						<InputOTPSlot index={3} />
						<InputOTPSlot index={4} />
						<InputOTPSlot index={5} />
					</InputOTPGroup>
				</InputOTP>
			</Row>
			<div className="grid gap-4 md:grid-cols-2">
				<Field>
					<FieldLabel htmlFor="design-country">Country Combobox</FieldLabel>
					<CountryCombobox
						id="design-country"
						value={country}
						onValueChange={setCountry}
					/>
				</Field>
				<Field>
					<FieldLabel htmlFor="design-languages">Languages Combobox</FieldLabel>
					<LocaleMultiCombobox
						id="design-languages"
						value={languages}
						onValueChange={setLanguages}
					/>
				</Field>
			</div>
		</Section>
	);
}
