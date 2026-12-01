"use client";

import { format } from "date-fns";
import { CalendarIcon, HandCoinsIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
	Field,
	FieldDescription,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";

export function AmountField({
	value,
	symbol,
	remaining,
	label,
	isPending,
	onBlur,
	onChange,
}: {
	value: string;
	symbol: string;
	remaining: number;
	label?: string;
	isPending: boolean;
	onBlur: () => void;
	onChange: (value: string) => void;
}) {
	return (
		<Field>
			<FieldLabel htmlFor="amount">Amount ({symbol})</FieldLabel>
			<Input
				id="amount"
				name="amount"
				type="number"
				value={value}
				onBlur={onBlur}
				onChange={(event) => onChange(event.target.value)}
				disabled={isPending}
			/>
			<FieldDescription>
				{label ?? "Remaining"} {symbol}
				{remaining.toLocaleString()}
			</FieldDescription>
		</Field>
	);
}

export function PaidAtField({
	value,
	isPending,
	onChange,
}: {
	value: string;
	isPending: boolean;
	onChange: (value: string) => void;
}) {
	const [open, setOpen] = useState(false);

	return (
		<Field>
			<FieldLabel htmlFor="paidAt">Paid On</FieldLabel>
			<Popover open={isPending ? false : open} onOpenChange={setOpen}>
				<PopoverTrigger asChild>
					<Button
						id="paidAt"
						variant="outline"
						className="w-full justify-start font-normal"
						disabled={isPending}
					>
						<CalendarIcon />
						{value ? format(new Date(value), "MMM d, yyyy") : "Pick a date"}
					</Button>
				</PopoverTrigger>
				<PopoverContent align="start" className="w-auto p-0">
					<Calendar
						mode="single"
						captionLayout="dropdown"
						selected={value ? new Date(value) : undefined}
						onSelect={(date) => {
							onChange(
								date
									? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
									: "",
							);
							setOpen(false);
						}}
					/>
				</PopoverContent>
			</Popover>
		</Field>
	);
}

export function TransactionIdField({
	value,
	isPending,
	onBlur,
	onChange,
}: {
	value: string | undefined;
	isPending: boolean;
	onBlur: () => void;
	onChange: (value: string) => void;
}) {
	return (
		<Field>
			<FieldLabel htmlFor="transactionId">Transaction ID (optional)</FieldLabel>
			<Input
				id="transactionId"
				name="transactionId"
				placeholder="UPI / bank reference"
				value={value ?? ""}
				onBlur={onBlur}
				onChange={(event) => onChange(event.target.value)}
				disabled={isPending}
			/>
		</Field>
	);
}

export function SubmitActions({
	isPending,
	isDirty,
	canSubmit,
	onReset,
	submitDisabled,
	label,
}: {
	isPending: boolean;
	isDirty: boolean;
	canSubmit: boolean;
	onReset: () => void;
	submitDisabled?: boolean;
	label: string;
}) {
	return (
		<div className="flex justify-end gap-3">
			<Button
				type="button"
				variant="outline"
				onClick={onReset}
				disabled={!isDirty || isPending}
			>
				Reset
			</Button>
			<Button
				type="submit"
				disabled={!isDirty || !canSubmit || isPending || submitDisabled}
			>
				{isPending ? <Spinner /> : <HandCoinsIcon />}
				{label}
			</Button>
		</div>
	);
}
