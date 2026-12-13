"use client";

import { CurrencyRadio } from "design/reui/currency-radio";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { Field, FieldGroup, FieldLabel } from "design/ui/field";
import { parseAsString, useQueryState } from "nuqs";
import { useEffect, useState } from "react";
import {
	Countries,
	type CountryCodes,
	CountryCurrencies,
	type CurrencyCodes,
	resolveCountryCode,
} from "utils";
import { stepParser } from "./query";

const countryCodes = Object.keys(Countries) as CountryCodes[];

function countryForCurrency(currency: string): CountryCodes | undefined {
	const match = (
		Object.entries(CountryCurrencies) as [CountryCodes, CurrencyCodes][]
	).find(([, code]) => code === currency);

	return match?.[0];
}

export function CurrencyStep() {
	const [countryParam, setCountryParam] = useQueryState(
		"country",
		parseAsString.withDefault(""),
	);
	const [, setStep] = useQueryState("step", stepParser);
	const initialCountry = resolveCountryCode(countryParam);
	const [currency, setCurrency] = useState<string>(
		initialCountry ? CountryCurrencies[initialCountry] : "",
	);
	const singleCountry = countryCodes.length === 1 ? countryCodes[0] : undefined;

	useEffect(() => {
		if (!singleCountry) return;
		void setCountryParam(singleCountry);
		void setStep("items");
	}, [singleCountry, setCountryParam, setStep]);

	// if (singleCountry) return null;

	return (
		<Card>
			<CardHeader>
				<CardTitle>Choose your currency</CardTitle>
				<CardDescription>
					Select your currency to see available courses and prices.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<FieldGroup>
					<Field>
						<CurrencyRadio
							className={"sm:grid-cols-1"}
							countryCodes={countryCodes}
							value={currency}
							onValueChange={(next) => {
								if (typeof next === "string") setCurrency(next);
							}}
						/>
					</Field>
				</FieldGroup>
			</CardContent>
			<CardFooter className="justify-end">
				<Button
					type="button"
					disabled={!currency}
					onClick={() => {
						const nextCountry = countryForCurrency(currency);
						if (!nextCountry) return;
						void setCountryParam(nextCountry);
						void setStep("items");
					}}
				>
					Continue
				</Button>
			</CardFooter>
		</Card>
	);
}
