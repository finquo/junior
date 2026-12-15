"use client";

import { useMutation } from "@tanstack/react-query";
import { format } from "date-fns";
import { Badge } from "design/ui/badge";
import { Button } from "design/ui/button";
import { ButtonGroup } from "design/ui/button-group";
import { Calendar } from "design/ui/calendar";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "design/ui/collapsible";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "design/ui/dialog";
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "design/ui/empty";
import { Field, FieldLabel } from "design/ui/field";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "design/ui/item";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "design/ui/select";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "design/ui/table";
import { toast } from "design/ui/toast";
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "design/ui/tooltip";
import {
	AlertTriangleIcon,
	ArrowDownIcon,
	ArrowUpIcon,
	BookOpenIcon,
	CalendarIcon,
	CheckCircleIcon,
	ChevronDownIcon,
	EllipsisVerticalIcon,
	ListChecksIcon,
	PlayIcon,
	RotateCcwIcon,
	StarIcon,
	VideoIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
	getRelateTime,
	mergeDateWithTimeString,
	minutesToTimeString,
} from "utils";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { cn } from "@/lib/utils";
import { slotLabel } from "../../../_components/slot-status";
import {
	isPastSlot,
	JOIN_WINDOW_MS,
	RateSlotDialog,
	SlotDetailsDialog,
	slotTime,
} from "./program-schedule";
import { QuizResultsDialog } from "./quiz-results-dialog";

type ProgramScheduleData = NonNullable<
	API_Returns["student"]["getProgramSchedule"]
>;
type ScheduleRow = ProgramScheduleData["rows"][number];
type SlotRecord = NonNullable<ScheduleRow["latestSlot"]>;

const TIME_OPTIONS = Array.from({ length: 48 }, (_, index) => {
	const value = minutesToTimeString(index * 30);
	const label = format(mergeDateWithTimeString(new Date(), value), "p");
	return { value, label };
});

function getInitialTime(date: Date | null): string {
	if (!date) return "09:00";
	const minutes =
		date.getHours() * 60 + Math.floor(date.getMinutes() / 30) * 30;
	return minutesToTimeString(minutes);
}

function LessonRescheduleDialog({
	lessonName,
	initialDate,
	isPending,
	onSave,
	onReset,
	children,
}: {
	lessonName: string;
	initialDate: Date | null;
	isPending: boolean;
	onSave: (timestamp: Date) => void;
	onReset?: () => void;
	children: React.ReactElement;
}) {
	const [open, setOpen] = useState(false);
	const [selectedDate, setSelectedDate] = useState<Date | undefined>(
		initialDate ?? undefined,
	);
	const [selectedTime, setSelectedTime] = useState<string>(
		getInitialTime(initialDate),
	);

	const handleOpenChange = (nextOpen: boolean) => {
		if (nextOpen) {
			setSelectedDate(initialDate ?? undefined);
			setSelectedTime(getInitialTime(initialDate));
		}
		setOpen(nextOpen);
	};

	const selectedTimeLabel =
		TIME_OPTIONS.find((opt) => opt.value === selectedTime)?.label ??
		selectedTime;

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogTrigger render={children} />
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Reschedule lesson</DialogTitle>
					<DialogDescription>
						Pick your preferred date and time for {lessonName}.
					</DialogDescription>
					<DialogDescription>
						Reset to go back to automatic 1 week gap scheduling.
					</DialogDescription>
				</DialogHeader>
				<div className="flex flex-col items-center gap-4">
					<Calendar
						mode="single"
						selected={selectedDate}
						onSelect={setSelectedDate}
						className="bg-secondary-background"
						classNames={{
							weekdays: "flex gap-1",
							week: "mt-2 flex gap-1",
							selected: "rounded-none bg-main/50",
							day_button:
								"rounded-md [&:not([data-selected-single=true])]:bg-background",
						}}
					/>

					<Field>
						<FieldLabel>Time</FieldLabel>
						<Select
							value={selectedTime}
							onValueChange={(value) => {
								if (value) setSelectedTime(value);
							}}
						>
							<SelectTrigger className="w-full">
								<SelectValue>{selectedTimeLabel}</SelectValue>
							</SelectTrigger>
							<SelectContent>
								{TIME_OPTIONS.map((opt) => (
									<SelectItem key={opt.value} value={opt.value}>
										{opt.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</Field>
				</div>
				<DialogFooter className="gap-2">
					{onReset && (
						<Button
							type="button"
							variant="red"
							className="md:me-auto"
							disabled={isPending}
							onClick={() => {
								onReset();
								setOpen(false);
							}}
						>
							<RotateCcwIcon />
							Reset
						</Button>
					)}
					<DialogClose render={<Button variant="neutral" />}>
						Cancel
					</DialogClose>
					<Button
						disabled={isPending || !selectedDate}
						onClick={() => {
							if (!selectedDate) return;
							onSave(mergeDateWithTimeString(selectedDate, selectedTime));
							setOpen(false);
						}}
					>
						Save
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

function PreviousSlotsToggle({ slots }: { slots: SlotRecord[] }) {
	const [open, setOpen] = useState(false);

	if (slots.length === 0) return null;

	return (
		<Collapsible open={open} onOpenChange={setOpen}>
			<CollapsibleTrigger
				render={
					<Button
						size="sm"
						variant="neutral"
						className="!shadow-none h-6 px-2 text-xs"
					/>
				}
			>
				<span>
					{slots.length} previous {slots.length === 1 ? "slot" : "slots"}
				</span>
				<ChevronDownIcon
					className={cn("size-3.5 transition-transform", open && "rotate-180")}
				/>
			</CollapsibleTrigger>
			<CollapsibleContent className="mt-2">
				<ItemGroup>
					{slots.map((slot) => (
						<SlotDetailsDialog key={slot.id} slot={slot} showJoin={false}>
							<Item size="sm" variant="neutral">
								<ItemContent>
									<ItemTitle className="text-xs">{slotTime(slot)}</ItemTitle>
									<Badge variant="amber">{slotLabel[slot.status]}</Badge>
								</ItemContent>
							</Item>
						</SlotDetailsDialog>
					))}
				</ItemGroup>
			</CollapsibleContent>
		</Collapsible>
	);
}

function OutOfOrderWarning() {
	return (
		<TooltipProvider>
			<Tooltip>
				<TooltipTrigger
					render={
						<Badge
							variant="amber"
							aria-label="Earlier than previous lesson"
							className="cursor-help"
						/>
					}
				>
					<AlertTriangleIcon />
				</TooltipTrigger>
				<TooltipContent className="max-w-xs">
					This lesson is scheduled earlier than the previous lesson. Reschedule
					it if you want to keep your lessons in order.
				</TooltipContent>
			</Tooltip>
		</TooltipProvider>
	);
}

function QuizActionButton({
	quiz,
	pastSlot,
}: {
	quiz: ScheduleRow["quiz"];
	pastSlot: SlotRecord;
}) {
	if (quiz.answeredCount === 0) {
		return (
			<QuizResultsDialog slot={pastSlot}>
				<Button size="sm" variant="amber">
					<PlayIcon />
					Take Quiz
				</Button>
			</QuizResultsDialog>
		);
	}

	const allCorrect = quiz.correctCount === quiz.totalQuestions;
	return (
		<QuizResultsDialog slot={pastSlot}>
			<Button size="sm" variant={allCorrect ? "default" : "amber"}>
				{quiz.correctCount}/{quiz.totalQuestions} Quiz
				<CheckCircleIcon />
			</Button>
		</QuizResultsDialog>
	);
}

function QuizCell({
	row,
	pastSlot,
}: {
	row: ScheduleRow;
	pastSlot: SlotRecord | null;
}) {
	const { quiz } = row;
	if (quiz.totalQuestions === 0) {
		return;
	}

	if (!pastSlot) {
		return null;
	}

	return <QuizActionButton quiz={quiz} pastSlot={pastSlot} />;
}

function RatingCell({ slot }: { slot: SlotRecord | null }) {
	if (!slot) {
		return <span className="text-foreground/60 text-xs">—</span>;
	}

	if (slot.rating != null) {
		return (
			<RateSlotDialog slotId={slot.id} initialRating={slot.rating}>
				<Button size="sm" variant={slot.rating === 5 ? "default" : "amber"}>
					<span>{slot.rating}/5</span>
					<StarIcon className="fill-current" />
				</Button>
			</RateSlotDialog>
		);
	}

	if (slot.status === "attended") {
		return (
			<RateSlotDialog slotId={slot.id}>
				<Button size="sm" variant="neutral">
					<StarIcon />
					Rate class
				</Button>
			</RateSlotDialog>
		);
	}

	return <span className="text-foreground/60 text-xs">—</span>;
}

function JoinButton({ slot, now }: { slot: SlotRecord; now: number }) {
	const canJoin = now >= new Date(slot.startTime).getTime() - JOIN_WINDOW_MS;

	if (!canJoin) {
		return (
			<Button size="sm" disabled>
				<VideoIcon />
				Join class
			</Button>
		);
	}

	return (
		<Button
			size="sm"
			nativeButton={false}
			render={
				<Link
					href={`/call/${slot.id}` as "/"}
					target="_blank"
					rel="noopener noreferrer"
				/>
			}
		>
			<VideoIcon />
			Join class
		</Button>
	);
}

const UNSCHEDULED_STATUS_LABELS: Record<
	Exclude<ScheduleRow["source"], "slot" | null> | "unset",
	string
> = {
	rescheduled: "Preferred Time",
	projected: "Based on a 1 week gap",
	unset: "Pending First Schedule",
};

function UnscheduledStatusBadge({ source }: { source: ScheduleRow["source"] }) {
	if (source === "slot") return null;
	const key = source ?? "unset";
	const variant = source === "rescheduled" ? "amber" : "neutral";
	return <Badge variant={variant}>{UNSCHEDULED_STATUS_LABELS[key]}</Badge>;
}

function TimingTooltip({
	slot,
	source,
	dateValue,
	now,
	children,
}: {
	slot: SlotRecord | null;
	source: ScheduleRow["source"];
	dateValue: Date | null;
	now: number;
	children: React.ReactElement;
}) {
	const targetDate = slot ? new Date(slot.startTime) : dateValue;
	const relative = targetDate
		? targetDate.getTime() > now
			? `in ${getRelateTime(targetDate, true)}`
			: `${getRelateTime(targetDate)} ago`
		: null;
	const reason = slot
		? "Confirmed class slot scheduled with your teacher."
		: source === "rescheduled"
			? "Your preferred date and time suggested to your scheduler."
			: source === "projected"
				? "Estimated 1 week after your previous lesson or program start date."
				: "Estimated once your program start date or previous class is scheduled.";

	return (
		<TooltipProvider>
			<Tooltip>
				<TooltipTrigger render={children} />
				<TooltipContent className="max-w-xs text-left">
					{relative && <div className="font-heading">{relative}</div>}
					<div className="text-xs opacity-90">{reason}</div>
				</TooltipContent>
			</Tooltip>
		</TooltipProvider>
	);
}

type LessonFilter = "all" | "past" | "current" | "upcoming";
type SortOrder = "asc" | "desc";

const FILTER_OPTIONS: { value: LessonFilter; label: string }[] = [
	{ value: "all", label: "All" },
	{ value: "past", label: "Past" },
	{ value: "current", label: "Current" },
	{ value: "upcoming", label: "Upcoming" },
];

export function UpcomingLessonCard({ rows }: { rows: ScheduleRow[] }) {
	const [filter, setFilter] = useState<LessonFilter>("all");
	const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
	const { mutate, isPending } = useMutation(
		api.student.rescheduleLesson.mutationOptions({
			onSuccess: (_, variables) => {
				refetchAPIs([
					api.core.self.student.queryKey(),
					api.student.get.queryKey(),
					api.student.getProgramSchedule.queryKey(),
				]);
				toast.add({
					title: variables.timestamp
						? "Preferred lesson date updated"
						: "Lesson date reset to automatic schedule",
					type: "success",
				});
			},
			onError: (error) => {
				toast.add({
					title: "Couldn't update lesson date",
					description: error.message,
					type: "error",
				});
			},
		}),
	);

	const now = Date.now();
	const filteredRows = rows
		.filter((item) => {
			if (filter === "all") return true;
			const slot = item.latestSlot;
			if (filter === "past") return Boolean(slot && isPastSlot(slot, now));
			if (filter === "current") return Boolean(slot && !isPastSlot(slot, now));
			return !slot;
		})
		.sort((a, b) =>
			sortOrder === "asc"
				? a.lesson.position - b.lesson.position
				: b.lesson.position - a.lesson.position,
		);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Lesson schedule</CardTitle>
				<CardDescription>
					Your past classes, upcoming booked sessions, and estimated weekly
					dates for remaining lessons.
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				{rows.length === 0 ? (
					<Empty>
						<EmptyHeader>
							<EmptyMedia variant="icon">
								<BookOpenIcon />
							</EmptyMedia>
							<EmptyTitle>No lessons yet</EmptyTitle>
							<EmptyDescription>
								Your program lessons will appear here once assigned.
							</EmptyDescription>
						</EmptyHeader>
					</Empty>
				) : (
					<>
						<Item className="justify-between p-2">
							<ButtonGroup wrap>
								{FILTER_OPTIONS.map((option) => (
									<Button
										key={option.value}
										size="sm"
										variant={filter === option.value ? "default" : "neutral"}
										onClick={() => setFilter(option.value)}
									>
										{option.label}
									</Button>
								))}
							</ButtonGroup>
							<Button
								size="sm"
								variant="neutral"
								className={"!shadow-none"}
								onClick={() =>
									setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
								}
							>
								{sortOrder === "asc" ? <ArrowUpIcon /> : <ArrowDownIcon />}
								{sortOrder === "asc" ? "Ascending" : "Descending"}
							</Button>
						</Item>

						{filteredRows.length === 0 ? (
							<Empty>
								<EmptyHeader>
									<EmptyMedia variant="icon">
										<BookOpenIcon />
									</EmptyMedia>
									<EmptyTitle>No {filter} lessons</EmptyTitle>
									<EmptyDescription>
										There are no lessons matching this filter right now.
									</EmptyDescription>
								</EmptyHeader>
								<EmptyContent>
									<Button
										size="sm"
										variant="neutral"
										onClick={() => setFilter("all")}
									>
										Show all
									</Button>
								</EmptyContent>
							</Empty>
						) : (
							<>
								<ItemGroup className="md:hidden">
									{filteredRows.map((item) => {
										const slot = item.latestSlot;
										const past = slot ? isPastSlot(slot, now) : false;
										const scheduled = Boolean(slot && !past);
										const dateValue = item.date ? new Date(item.date) : null;

										const hasPastActions =
											past &&
											slot &&
											(item.quiz.totalQuestions > 0 ||
												slot.rating != null ||
												slot.status === "attended");
										const showMobileActions =
											!slot || scheduled || hasPastActions;

										return (
											<Item
												key={item.lesson.id}
												variant="neutral"
												orientation="horizontal"
											>
												<ItemContent>
													<ItemTitle>
														Lesson {item.lesson.position}: {item.lesson.name}
													</ItemTitle>
													{item.lesson.description && (
														<ItemDescription>
															{item.lesson.description}
														</ItemDescription>
													)}
													<TimingTooltip
														slot={slot}
														source={item.source}
														dateValue={dateValue}
														now={now}
													>
														<ItemDescription className="w-fit cursor-help">
															{slot
																? scheduled
																	? `${slotTime(slot)} (in ${getRelateTime(new Date(slot.startTime), true)})`
																	: slotTime(slot)
																: dateValue
																	? format(dateValue, "EEE, MMM d, yyyy · p")
																	: "Date not set"}
														</ItemDescription>
													</TimingTooltip>
													<div className="mt-1 flex flex-wrap gap-1.5">
														{slot ? (
															<Badge variant={past ? "main" : "neutral"}>
																{slotLabel[slot.status]}
															</Badge>
														) : (
															<UnscheduledStatusBadge source={item.source} />
														)}
														{item.outOfOrder && <OutOfOrderWarning />}
													</div>
													<PreviousSlotsToggle slots={item.previousSlots} />
												</ItemContent>
												{slot && (
													<ItemMedia>
														<SlotDetailsDialog slot={slot} showJoin={scheduled}>
															<Button
																size="icon-xxs"
																variant="neutralNoShadow"
																aria-label="Class details"
															>
																<EllipsisVerticalIcon />
															</Button>
														</SlotDetailsDialog>
													</ItemMedia>
												)}
												{showMobileActions && (
													<ItemActions
														className="flex-wrap *:flex-1"
														style={{ flexBasis: "100%" }}
													>
														{slot ? (
															<>
																{scheduled && (
																	<JoinButton slot={slot} now={now} />
																)}
																{past && item.quiz.totalQuestions > 0 && (
																	<QuizActionButton
																		quiz={item.quiz}
																		pastSlot={slot}
																	/>
																)}
																{past &&
																	(slot.rating != null ||
																		slot.status === "attended") && (
																		<RatingCell slot={slot} />
																	)}
															</>
														) : (
															<LessonRescheduleDialog
																lessonName={item.lesson.name}
																initialDate={dateValue}
																isPending={isPending}
																onSave={(timestamp) =>
																	mutate({
																		lessonId: item.lesson.id,
																		timestamp,
																	})
																}
																onReset={
																	item.source === "rescheduled"
																		? () =>
																				mutate({
																					lessonId: item.lesson.id,
																					timestamp: null,
																				})
																		: undefined
																}
															>
																<Button
																	size="sm"
																	variant={
																		item.source === "rescheduled"
																			? "default"
																			: "neutral"
																	}
																>
																	<CalendarIcon />
																	{item.source === "rescheduled"
																		? "Rescheduled"
																		: "Reschedule"}
																</Button>
															</LessonRescheduleDialog>
														)}
													</ItemActions>
												)}
											</Item>
										);
									})}
								</ItemGroup>

								<div className="hidden md:block">
									<Table className="table-fixed">
										<TableHeader>
											<TableRow>
												<TableHead className="w-2/5">Lesson</TableHead>
												<TableHead className="text-center">Timing</TableHead>
												<TableHead className="text-right">Actions</TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{filteredRows.map((item, i) => {
												const slot = item.latestSlot;
												const past = slot ? isPastSlot(slot, now) : false;
												const scheduled = Boolean(slot && !past);
												const dateValue = item.date
													? new Date(item.date)
													: null;

												return (
													<TableRow key={item.lesson.id}>
														<TableCell>
															<div className="flex flex-col gap-1">
																<span className="font-medium">
																	{i + 1}. {item.lesson.name}
																</span>
																{item.lesson.description && (
																	<span className="wrap-break-word text-foreground/70 text-xs">
																		{item.lesson.description}
																	</span>
																)}
																{(slot || item.outOfOrder) && (
																	<div className="flex flex-wrap gap-1.5">
																		{slot && (
																			<Badge
																				variant={past ? "main" : "neutral"}
																			>
																				{slotLabel[slot.status]}
																			</Badge>
																		)}
																		{item.outOfOrder && <OutOfOrderWarning />}
																	</div>
																)}
																<PreviousSlotsToggle
																	slots={item.previousSlots}
																/>
															</div>
														</TableCell>
														<TableCell className="text-center">
															<TimingTooltip
																slot={slot}
																source={item.source}
																dateValue={dateValue}
																now={now}
															>
																<div className="flex flex-col items-center gap-1">
																	{slot ? (
																		<>
																			<span className="text-sm">
																				{format(
																					new Date(slot.startTime),
																					"EEE, MMM d, yyyy",
																				)}
																			</span>
																			<span className="text-foreground/70 text-xs">
																				{`${format(new Date(slot.startTime), "p")} - ${format(new Date(slot.expectedEndTime), "p")}`}
																			</span>
																			{scheduled && (
																				<span className="text-foreground/70 text-xs">
																					in{" "}
																					{getRelateTime(
																						new Date(slot.startTime),
																						true,
																					)}
																				</span>
																			)}
																		</>
																	) : dateValue ? (
																		<>
																			<span className="text-sm">
																				{format(dateValue, "EEE, MMM d, yyyy")}
																			</span>
																			<span className="text-foreground/70 text-xs">
																				{format(dateValue, "p")}
																			</span>
																		</>
																	) : (
																		<span className="text-sm">—</span>
																	)}
																	{!slot && (
																		<UnscheduledStatusBadge
																			source={item.source}
																		/>
																	)}
																</div>
															</TimingTooltip>
														</TableCell>
														<TableCell className="text-right">
															<div className="flex flex-row flex-wrap justify-end gap-2">
																{slot ? (
																	<>
																		{scheduled && (
																			<JoinButton slot={slot} now={now} />
																		)}
																		<QuizCell
																			row={item}
																			pastSlot={past ? slot : null}
																		/>
																		{past &&
																			slot &&
																			(slot.rating != null ||
																				slot.status === "attended") && (
																				<RatingCell slot={slot} />
																			)}
																		<SlotDetailsDialog
																			slot={slot}
																			showJoin={scheduled}
																		>
																			<Button
																				size="icon-sm"
																				variant="neutral"
																				aria-label="Class details"
																			>
																				<EllipsisVerticalIcon />
																			</Button>
																		</SlotDetailsDialog>
																	</>
																) : (
																	<LessonRescheduleDialog
																		lessonName={item.lesson.name}
																		initialDate={dateValue}
																		isPending={isPending}
																		onSave={(timestamp) =>
																			mutate({
																				lessonId: item.lesson.id,
																				timestamp,
																			})
																		}
																		onReset={
																			item.source === "rescheduled"
																				? () =>
																						mutate({
																							lessonId: item.lesson.id,
																							timestamp: null,
																						})
																				: undefined
																		}
																	>
																		<Button
																			size="sm"
																			variant={
																				item.source === "rescheduled"
																					? "default"
																					: "neutral"
																			}
																		>
																			<CalendarIcon />
																			{item.source === "rescheduled"
																				? "Rescheduled"
																				: "Reschedule"}
																		</Button>
																	</LessonRescheduleDialog>
																)}
															</div>
														</TableCell>
													</TableRow>
												);
											})}
										</TableBody>
									</Table>
								</div>
							</>
						)}
					</>
				)}
			</CardContent>
		</Card>
	);
}
