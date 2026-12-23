"use client";

import { AllowedCurrencies } from "backend/config";
import { CurrencyRadio } from "design/brand/custom/currency-radio";
import { Button } from "design/brand/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/brand/ui/card";
import { Field, FieldGroup } from "design/brand/ui/field";
import { parseAsString, useQueryState } from "nuqs";
import { useEffect, useState } from "react";
import { stepParser } from "./query";

export function CurrencyStep() {
	const [currencyParam, setCurrencyParam] = useQueryState(
		"currency",
		parseAsString.withDefault(""),
	);
	const [, setStep] = useQueryState("step", stepParser);
	const initialCurrency =
		AllowedCurrencies.find((code) => code === currencyParam.toUpperCase()) ??
		"";
	const [currency, setCurrency] = useState<string>(initialCurrency);
	const singleCurrency =
		AllowedCurrencies.length === 1 ? AllowedCurrencies[0] : undefined;

	useEffect(() => {
		if (!singleCurrency) return;
		void setCurrencyParam(singleCurrency);
		void setStep("items");
	}, [singleCurrency, setCurrencyParam, setStep]);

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
							className="sm:grid-cols-1"
							currencyCodes={AllowedCurrencies}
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
						if (!currency) return;
						void setCurrencyParam(currency);
						void setStep("items");
					}}
				>
					Continue
				</Button>
			</CardFooter>
		</Card>
	);
}
