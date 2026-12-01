"use client";

import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Field, FieldLabel } from "@/components/ui/field";
import { AmountField } from "./fields";

export function QuickAmountField({
	value,
	symbol,
	remaining,
	quickAmounts,
	isPending,
	onBlur,
	onChange,
}: {
	value: string;
	symbol: string;
	remaining: number;
	quickAmounts: number[];
	isPending: boolean;
	onBlur: () => void;
	onChange: (value: string) => void;
}) {
	return (
		<Field>
			<FieldLabel htmlFor="amount">Amount ({symbol})</FieldLabel>
			<ButtonGroup>
				{quickAmounts.map((amount) => (
					<Button
						key={amount}
						type="button"
						variant={String(amount) === value ? "default" : "outline"}
						onClick={() => onChange(String(amount))}
						disabled={isPending || amount > remaining}
					>
						{symbol}
						{amount.toLocaleString()}
					</Button>
				))}
			</ButtonGroup>
			<AmountField
				value={value}
				symbol={symbol}
				remaining={remaining}
				isPending={isPending}
				onBlur={onBlur}
				onChange={onChange}
			/>
		</Field>
	);
}
