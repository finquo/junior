"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { projectLessonSchedule } from "backend/config";
import { format } from "date-fns";
import { Alert, AlertDescription, AlertTitle } from "design/ui/alert";
import { Badge } from "design/ui/badge";
import { Button } from "design/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "design/ui/empty";
import { Input } from "design/ui/input";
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
	RotateCcwIcon,
	XIcon,
} from "lucide-react";
import { useState } from "react";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";

type LessonRecord = API_Returns["student"]["getLessons"][number];
type SlotRecord = API_Returns["student"]["getSlots"][number];

function toDateTimeLocalValue(date: Date | null): string {
	if (!date) return "";
	const pad = (n: number) => String(n).padStart(2, "0");
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function UpcomingLessonCard({
	lessons,
	slots,
	onClose,
}: {
	lessons: LessonRecord[];
	slots: SlotRecord[];
	onClose: () => void;
}) {
	const [drafts, setDrafts] = useState<Record<string, string>>({});
	const { data: student } = useQuery(api.core.self.student.queryOptions());

	const { mutate, isPending } = useMutation(
		api.student.rescheduleLesson.mutationOptions({
			onSuccess: (_, variables) => {
				setDrafts((prev) => {
					const next = { ...prev };
					delete next[variables.lessonId];
					return next;
				});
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
				<CardAction>
					<Button
						size="icon-sm"
						variant="neutral"
						onClick={onClose}
						aria-label="Close upcoming lesson schedule"
					>
						<XIcon />
					</Button>
				</CardAction>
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
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead className="w-12">#</TableHead>
								<TableHead>Lesson</TableHead>
								<TableHead>Status</TableHead>
								<TableHead>Scheduled / Preferred Date</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{projected.map((item) => {
								const isLocked = item.lesson.attended || item.source === "slot";
								const currentInput =
									drafts[item.lesson.id] ?? toDateTimeLocalValue(item.date);
								const originalInput = toDateTimeLocalValue(item.date);
								const isDirty =
									drafts[item.lesson.id] !== undefined &&
									drafts[item.lesson.id] !== originalInput &&
									drafts[item.lesson.id] !== "";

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
												<span className="font-medium">{item.lesson.name}</span>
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
											{isLocked ? (
												<span className="text-sm">
													{item.date
														? format(item.date, "EEE, MMM d, yyyy · p")
														: "—"}
												</span>
											) : (
												<div className="flex flex-wrap items-center gap-2">
													<Input
														type="datetime-local"
														value={currentInput}
														disabled={isPending}
														onChange={(e) =>
															setDrafts((prev) => ({
																...prev,
																[item.lesson.id]: e.target.value,
															}))
														}
														className="w-56"
													/>
													{isDirty && (
														<Button
															size="sm"
															disabled={isPending}
															onClick={() => {
																const parsed = new Date(currentInput);
																if (Number.isNaN(parsed.getTime())) return;
																mutate({
																	lessonId: item.lesson.id,
																	timestamp: parsed,
																});
															}}
														>
															Save
														</Button>
													)}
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
				)}
			</CardContent>
		</Card>
	);
}
