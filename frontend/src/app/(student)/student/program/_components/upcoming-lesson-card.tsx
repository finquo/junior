"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { projectLessonSchedule } from "backend/config";
import { format } from "date-fns";
import { Alert, AlertDescription, AlertTitle } from "design/ui/alert";
import { Badge } from "design/ui/badge";
import { Button } from "design/ui/button";
import { Calendar } from "design/ui/calendar";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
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
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "design/ui/empty";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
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
	AlertTriangleIcon,
	BookOpenIcon,
	CalendarIcon,
	RotateCcwIcon,
} from "lucide-react";
import { useState } from "react";
import { mergeDateWithTimeString, minutesToTimeString } from "utils";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";

type LessonRecord = API_Returns["student"]["getLessons"][number];
type SlotRecord = API_Returns["student"]["getSlots"][number];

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
}: {
	lessonName: string;
	initialDate: Date | null;
	isPending: boolean;
	onSave: (timestamp: Date) => void;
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
			<DialogTrigger render={<Button size="sm" variant="neutral" />}>
				<CalendarIcon />
				Reschedule
			</DialogTrigger>
			<DialogContent className="sm:max-w-sm">
				<DialogHeader>
					<DialogTitle>Reschedule lesson</DialogTitle>
					<DialogDescription>
						Pick your preferred date and time for {lessonName}.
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
							week: "mt-2 flex w-full gap-1",
							selected: "rounded-none bg-main/50",
							day_button:
								"rounded-md [&:not([data-selected-single=true])]:bg-background",
						}}
					/>
					<div className="flex w-full flex-col gap-1.5">
						<span className="font-heading text-xs">Time</span>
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
					</div>
				</div>
				<DialogFooter>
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

export function UpcomingLessonCard({
	lessons,
	slots,
}: {
	lessons: LessonRecord[];
	slots: SlotRecord[];
}) {
	const { data: student } = useQuery(api.core.self.student.queryOptions());

	const { mutate, isPending } = useMutation(
		api.student.rescheduleLesson.mutationOptions({
			onSuccess: (_, variables) => {
				refetchAPIs([
					api.core.self.student.queryKey(),
					api.student.get.queryKey(),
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

	const projected = projectLessonSchedule({
		lessons,
		startAt: student?.startAt ?? null,
		slots,
		rescheduled: student?.rescheduled ?? [],
	});
	const hasOutOfOrder = projected.some((item) => item.outOfOrder);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Upcoming lesson schedule</CardTitle>
				<CardDescription>
					Estimated weekly dates based on your last slot or start date. Update
					any unscheduled lesson to share your preferred date with your
					scheduler.
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				{hasOutOfOrder && (
					<Alert>
						<AlertTriangleIcon />
						<AlertTitle>Schedule order warning</AlertTitle>
						<AlertDescription>
							One or more lessons are set earlier than the preceding lesson.
							Please review the highlighted rows.
						</AlertDescription>
					</Alert>
				)}

				{projected.length === 0 ? (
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
						<ItemGroup className="md:hidden">
							{projected.map((item) => {
								const isLocked = item.lesson.attended || item.source === "slot";
								const statusBadge = item.lesson.attended ? (
									<Badge variant="main">Done</Badge>
								) : item.source === "slot" ? (
									<Badge variant="neutral">Slot booked</Badge>
								) : item.source === "rescheduled" ? (
									<Badge variant="amber">Preferred</Badge>
								) : item.source === "projected" ? (
									<Badge variant="neutral">Estimated</Badge>
								) : (
									<Badge variant="neutral">Not set</Badge>
								);

								return (
									<Item key={item.lesson.id} variant="neutral">
										<ItemContent>
											<ItemTitle className="flex flex-wrap items-center gap-2">
												<span>
													Lesson {item.position}: {item.lesson.name}
												</span>
												{statusBadge}
											</ItemTitle>
											<ItemDescription>
												{item.date
													? format(item.date, "EEE, MMM d, yyyy · p")
													: "Date not set"}
											</ItemDescription>
											{item.outOfOrder && (
												<Badge variant="amber" className="mt-1 w-fit">
													<AlertTriangleIcon />
													Earlier than previous lesson
												</Badge>
											)}
										</ItemContent>
										{!isLocked && (
											<ItemActions
												className="*:flex-1"
												style={{ flexBasis: "100%" }}
											>
												<LessonRescheduleDialog
													lessonName={item.lesson.name}
													initialDate={item.date}
													isPending={isPending}
													onSave={(timestamp) =>
														mutate({
															lessonId: item.lesson.id,
															timestamp,
														})
													}
												/>
												{item.source === "rescheduled" && (
													<Button
														size="sm"
														variant="neutral"
														disabled={isPending}
														onClick={() =>
															mutate({
																lessonId: item.lesson.id,
																timestamp: null,
															})
														}
													>
														<RotateCcwIcon />
														Reset
													</Button>
												)}
											</ItemActions>
										)}
									</Item>
								);
							})}
						</ItemGroup>

						<div className="hidden md:block">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead className="w-12">#</TableHead>
										<TableHead>Lesson</TableHead>
										<TableHead>Status</TableHead>
										<TableHead>Scheduled / Preferred Date</TableHead>
										<TableHead className="text-right">Actions</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{projected.map((item) => {
										const isLocked =
											item.lesson.attended || item.source === "slot";
										const statusBadge = item.lesson.attended ? (
											<Badge variant="main">Done</Badge>
										) : item.source === "slot" ? (
											<Badge variant="neutral">Slot booked</Badge>
										) : item.source === "rescheduled" ? (
											<Badge variant="amber">Preferred</Badge>
										) : item.source === "projected" ? (
											<Badge variant="neutral">Estimated</Badge>
										) : (
											<Badge variant="neutral">Not set</Badge>
										);

										return (
											<TableRow key={item.lesson.id}>
												<TableCell className="font-medium">
													{item.position}
												</TableCell>
												<TableCell>
													<div className="flex flex-col gap-1">
														<span className="font-medium">
															{item.lesson.name}
														</span>
														{item.outOfOrder && (
															<Badge variant="amber" className="w-fit">
																<AlertTriangleIcon />
																Earlier than previous lesson
															</Badge>
														)}
													</div>
												</TableCell>
												<TableCell>{statusBadge}</TableCell>
												<TableCell>
													<span className="text-sm">
														{item.date
															? format(item.date, "EEE, MMM d, yyyy · p")
															: "—"}
													</span>
												</TableCell>
												<TableCell className="text-right">
													{!isLocked && (
														<div className="flex justify-end gap-2">
															<LessonRescheduleDialog
																lessonName={item.lesson.name}
																initialDate={item.date}
																isPending={isPending}
																onSave={(timestamp) =>
																	mutate({
																		lessonId: item.lesson.id,
																		timestamp,
																	})
																}
															/>
															{item.source === "rescheduled" && (
																<Button
																	size="sm"
																	variant="neutral"
																	disabled={isPending}
																	onClick={() =>
																		mutate({
																			lessonId: item.lesson.id,
																			timestamp: null,
																		})
																	}
																>
																	<RotateCcwIcon />
																	Reset
																</Button>
															)}
														</div>
													)}
												</TableCell>
											</TableRow>
										);
									})}
								</TableBody>
							</Table>
						</div>
					</>
				)}
			</CardContent>
		</Card>
	);
}
