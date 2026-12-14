"use client";

import { useQuery } from "@tanstack/react-query";
import { projectLessonSchedule } from "backend/config";
import { AlertTriangleIcon, CalendarClockIcon } from "lucide-react";
import { formatDateTime } from "utils";
import Loader from "@/components/loader";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge, ColorBadge } from "@/components/ui/badge";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";

type StudentData = NonNullable<API_Returns["core"]["student"]["get"]>;

export function StudentLessonSchedule({ student }: { student: StudentData }) {
	const { data: lessonsData, isPending: lessonsPending } = useQuery({
		...api.core.student.lessons.queryOptions({ input: { id: student.id } }),
		enabled: Boolean(student.program),
	});
	const { data: slots = [], isPending: slotsPending } = useQuery({
		...api.core.student.getSlots.queryOptions({ input: { id: student.id } }),
		enabled: Boolean(student.program),
	});

	if (!student.program) return null;

	if (lessonsPending || slotsPending) {
		return <Loader />;
	}

	const lessons = lessonsData?.lessons ?? [];
	if (lessons.length === 0) return null;

	const attendedSet = new Set(lessonsData?.attendedLessons ?? []);
	const projected = projectLessonSchedule({
		lessons,
		startAt: student.startAt,
		slots,
		rescheduled: student.rescheduled ?? [],
	});
	const hasOutOfOrder = projected.some((item) => item.outOfOrder);

	return (
		<Card size="sm">
			<CardHeader>
				<CardTitle className="flex items-center gap-2">
					<CalendarClockIcon className="size-4" />
					Lesson schedule reference
				</CardTitle>
				<CardDescription>
					Approximate weekly schedule from the student&apos;s last slot or start
					date, including any dates the student rescheduled.
				</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-3">
				{hasOutOfOrder && (
					<Alert variant="destructive">
						<AlertTriangleIcon />
						<AlertTitle>Out-of-order preference</AlertTitle>
						<AlertDescription>
							The student set at least one lesson date earlier than the
							preceding lesson.
						</AlertDescription>
					</Alert>
				)}
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead className="w-12">#</TableHead>
							<TableHead>Lesson</TableHead>
							<TableHead>Source</TableHead>
							<TableHead>Target / Scheduled Date</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{projected.map((item) => {
							const isDone = attendedSet.has(item.lesson.id);
							const sourceBadge = isDone ? (
								<ColorBadge variant="success">Attended</ColorBadge>
							) : item.source === "slot" ? (
								<Badge variant="secondary">Slot booked</Badge>
							) : item.source === "rescheduled" ? (
								<ColorBadge variant="warning">Student preferred</ColorBadge>
							) : item.source === "projected" ? (
								<Badge variant="outline">Estimated (+1 wk)</Badge>
							) : (
								<Badge variant="outline">Not set</Badge>
							);

							return (
								<TableRow key={item.lesson.id}>
									<TableCell>{item.position}</TableCell>
									<TableCell>
										<div className="flex flex-wrap items-center gap-2">
											<span>{item.lesson.name}</span>
											{item.outOfOrder && (
												<ColorBadge variant="warning">Out of order</ColorBadge>
											)}
										</div>
									</TableCell>
									<TableCell>{sourceBadge}</TableCell>
									<TableCell>
										{item.date ? formatDateTime(item.date) : "—"}
									</TableCell>
								</TableRow>
							);
						})}
					</TableBody>
				</Table>
			</CardContent>
		</Card>
	);
}
