"use client";

import { useQuery } from "@tanstack/react-query";
import { projectLessonSchedule } from "backend/config";
import { CalendarCheck2Icon } from "lucide-react";
import { parseAsIsoDate, useQueryState } from "nuqs";
import { formatDateTime, minutesToTimeString } from "utils";
import { Badge, ColorBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { api } from "@/hooks/api";

export function LessonRecommendation() {
	const [studentId] = useQueryState("studentId");
	const [lessonId] = useQueryState("lessonId");
	const [, setDate] = useQueryState("date", parseAsIsoDate);
	const [, setTime] = useQueryState("time");

	const { data: student } = useQuery({
		...api.core.student.get.queryOptions({ input: { id: studentId ?? "" } }),
		enabled: Boolean(studentId),
	});
	const { data: lessonsData } = useQuery({
		...api.core.student.lessons.queryOptions({
			input: { id: studentId ?? "" },
		}),
		enabled: Boolean(studentId),
	});
	const { data: slots = [] } = useQuery({
		...api.core.student.getSlots.queryOptions({
			input: { id: studentId ?? "" },
		}),
		enabled: Boolean(studentId),
	});

	if (!studentId || !student || !lessonsData) return null;

	const projected = projectLessonSchedule({
		lessons: lessonsData.lessons,
		startAt: student.startAt,
		slots,
		rescheduled: student.rescheduled ?? [],
	});

	const attendedSet = new Set(lessonsData.attendedLessons);
	const target = lessonId
		? projected.find((item) => item.lesson.id === lessonId)
		: projected.find(
				(item) => !attendedSet.has(item.lesson.id) && item.source !== "slot",
			);

	if (!target?.date) return null;

	const targetDate = target.date;
	const sourceBadge =
		target.source === "rescheduled" ? (
			<ColorBadge variant="warning">Student preferred</ColorBadge>
		) : target.source === "slot" ? (
			<Badge variant="secondary">Slot booked</Badge>
		) : (
			<Badge variant="outline">Estimated (+1 wk)</Badge>
		);

	return (
		<Item variant="muted">
			<ItemMedia variant="icon">
				<CalendarCheck2Icon />
			</ItemMedia>
			<ItemContent>
				<ItemTitle className="flex flex-wrap items-center gap-2">
					<span>
						Lesson {target.position}: {target.lesson.name}
					</span>
					{sourceBadge}
				</ItemTitle>
				<ItemDescription>
					Recommended date: {formatDateTime(targetDate)}
				</ItemDescription>
			</ItemContent>
			<ItemActions>
				<Button
					type="button"
					size="sm"
					variant="outline"
					onClick={() => {
						setDate(targetDate);
						setTime(
							minutesToTimeString(
								targetDate.getHours() * 60 + targetDate.getMinutes(),
							),
						);
					}}
				>
					Use date
				</Button>
			</ItemActions>
		</Item>
	);
}
