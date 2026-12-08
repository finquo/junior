"use client";

import { CalendarIcon, XIcon } from "lucide-react";
import {
	formatDateTime,
	mergeDateWithTimeString,
	minutesToTimeString,
} from "utils";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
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
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { CalenderPicker } from "../../slots/_components/calender";
import { TimeCard } from "../../slots/_components/time-card";

const DEFAULT_TIME = "09:00";

export function StartAtPicker({
	value,
	onChange,
	disabled,
}: {
	value: Date | null;
	onChange: (value: Date | null) => void;
	disabled?: boolean;
}) {
	const time = value
		? minutesToTimeString(value.getHours() * 60 + value.getMinutes())
		: DEFAULT_TIME;
	const label = value ? formatDateTime(value) : "Pick a date";

	return (
		<Field>
			<FieldLabel htmlFor="startAt">First lesson</FieldLabel>
			<ButtonGroup>
				<Dialog>
					<DialogTrigger asChild>
						<Button
							id="startAt"
							type="button"
							variant="outline"
							disabled={disabled}
						>
							<CalendarIcon />
							{label}
						</Button>
					</DialogTrigger>
					<DialogContent className="max-h-[90vh] overflow-y-auto">
						<DialogHeader>
							<DialogTitle>First lesson</DialogTitle>
							<DialogDescription>
								When the student wants to attend their first lesson. The time is
								9:00 AM unless you change it.
							</DialogDescription>
						</DialogHeader>
						<CalenderPicker
							value={value ?? undefined}
							onChange={(date) => {
								if (date) onChange(mergeDateWithTimeString(date, time));
							}}
						/>
						{value && (
							<TimeCard
								date={value}
								time={time}
								onTimeChange={(next) =>
									onChange(mergeDateWithTimeString(value, next))
								}
							/>
						)}
						<DialogFooter>
							<DialogClose asChild>
								<Button type="button">Done</Button>
							</DialogClose>
						</DialogFooter>
					</DialogContent>
				</Dialog>
				{value && (
					<Button
						type="button"
						variant="outline"
						size="icon"
						aria-label="Clear first lesson date"
						disabled={disabled}
						onClick={() => onChange(null)}
					>
						<XIcon />
					</Button>
				)}
			</ButtonGroup>
			<FieldDescription>Optional.</FieldDescription>
		</Field>
	);
}
