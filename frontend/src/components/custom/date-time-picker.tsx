"use client";

import { addDays, addHours, format } from "date-fns";
import { CalendarIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { mergeDateWithTimeString, minutesToTimeString } from "utils";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Calendar } from "@/components/ui/calendar";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";

const TIME_OPTIONS = Array.from({ length: 48 }, (_, index) => {
	const value = minutesToTimeString(index * 30);
	const label = format(mergeDateWithTimeString(new Date(), value), "p");
	return { value, label };
});

const DAY_OPTIONS = [
	{ label: "Tomorrow", days: 1 },
	{ label: "2 days", days: 2 },
	{ label: "3 days", days: 3 },
	{ label: "5 days", days: 5 },
];

const HOUR_OPTIONS = [1, 3, 6, 12, 24];

const getTime = (date?: Date) =>
	date
		? minutesToTimeString(
				date.getHours() * 60 + Math.floor(date.getMinutes() / 30) * 30,
			)
		: "09:00";

export function DateTimePicker({
	id,
	title,
	description,
	value,
	onChange,
	disabled,
}: {
	id?: string;
	title: string;
	description?: string;
	value?: Date;
	onChange: (value?: Date) => void;
	disabled?: boolean;
}) {
	const [date, setDate] = useState<Date | undefined>(value);
	const [time, setTime] = useState(getTime(value));

	const label = value ? format(value, "MMM d, yyyy h:mm a") : "Pick a date";
	const timeLabel = TIME_OPTIONS.find((opt) => opt.value === time)?.label;

	return (
		<ButtonGroup>
			<Dialog
				onOpenChange={(open) => {
					if (!open) return;
					setDate(value);
					setTime(getTime(value));
				}}
			>
				<DialogTrigger asChild>
					<Button id={id} type="button" variant="outline" disabled={disabled}>
						<CalendarIcon />
						{label}
					</Button>
				</DialogTrigger>
				<DialogContent className="max-h-[90vh] overflow-y-auto">
					<DialogHeader>
						<DialogTitle>{title}</DialogTitle>
						{description && (
							<DialogDescription>{description}</DialogDescription>
						)}
					</DialogHeader>
					<Field>
						<FieldLabel>Quick pick</FieldLabel>
						<ButtonGroup>
							{DAY_OPTIONS.map((option) => (
								<DialogClose asChild key={option.label}>
									<Button
										type="button"
										variant="outline"
										size="sm"
										onClick={() => onChange(addDays(new Date(), option.days))}
									>
										{option.label}
									</Button>
								</DialogClose>
							))}
						</ButtonGroup>
						<ButtonGroup>
							{HOUR_OPTIONS.map((hours) => (
								<DialogClose asChild key={hours}>
									<Button
										type="button"
										variant="outline"
										size="sm"
										onClick={() => onChange(addHours(new Date(), hours))}
									>
										{hours === 1 ? "In 1 hour" : `${hours}h`}
									</Button>
								</DialogClose>
							))}
						</ButtonGroup>
					</Field>
					<Calendar
						className="mx-auto rounded-3xl"
						mode="single"
						selected={date}
						onSelect={setDate}
						disablePreviousDates
					/>
					<Field>
						<FieldLabel>Time</FieldLabel>
						<Select
							value={time}
							onValueChange={(next) => next && setTime(next)}
						>
							<SelectTrigger className="w-full min-w-[200px]">
								<SelectValue>{timeLabel}</SelectValue>
							</SelectTrigger>
							<SelectContent>
								<SelectGroup>
									{TIME_OPTIONS.map((opt) => (
										<SelectItem key={opt.value} value={opt.value}>
											{opt.label}
										</SelectItem>
									))}
								</SelectGroup>
							</SelectContent>
						</Select>
					</Field>
					<DialogFooter>
						<DialogClose asChild>
							<Button type="button" variant="outline">
								Cancel
							</Button>
						</DialogClose>
						<DialogClose asChild>
							<Button
								type="button"
								disabled={!date}
								onClick={() =>
									date && onChange(mergeDateWithTimeString(date, time))
								}
							>
								Save
							</Button>
						</DialogClose>
					</DialogFooter>
				</DialogContent>
			</Dialog>
			{value && (
				<Button
					type="button"
					variant="outline"
					size="icon"
					aria-label="Clear date"
					disabled={disabled}
					onClick={() => onChange(undefined)}
				>
					<XIcon />
				</Button>
			)}
		</ButtonGroup>
	);
}
