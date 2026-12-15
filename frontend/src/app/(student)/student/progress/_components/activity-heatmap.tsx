"use client";

import { getUtcDay } from "backend/config";
import { format, parseISO } from "date-fns";
import {
	CalendarHeatmap,
	CalendarHeatmapBlock,
	CalendarHeatmapBody,
	CalendarHeatmapFooter,
	CalendarHeatmapLegend,
	CalendarHeatmapStat,
} from "design/heatmap/calendar-heatmap";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import type { API_Returns } from "@/lib/api";

type ActivityRow = API_Returns["student"]["getActivity"][number];

const toMinutes = (seconds: number) => Math.round(seconds / 60);

export function ActivityHeatmap({
	activity,
	hasCourses = true,
	hasProgram = false,
}: {
	activity: ActivityRow[];
	hasCourses?: boolean;
	hasProgram?: boolean;
}) {
	const byDay = new Map(activity.map((row) => [row.day, row]));
	const today = new Date();
	today.setUTCHours(0, 0, 0, 0);
	const start = new Date(
		Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 2, 1),
	);
	const end = new Date(
		Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0),
	);
	const data = Array.from(
		{ length: Math.floor((end.getTime() - start.getTime()) / 86_400_000) + 1 },
		(_, index) => {
			const date = new Date(start);
			date.setUTCDate(start.getUTCDate() + index);
			const day = getUtcDay(date);
			const row = byDay.get(day);
			const value =
				date > today || !row
					? 0
					: hasCourses
						? row.watchSeconds + row.classesAttended * 1800
						: row.classesAttended;
			return { date: day, value };
		},
	);
	const activeDays = data.filter((cell) => cell.value > 0).length;
	const description = hasCourses
		? hasProgram
			? "Your daily watch time and live classes for the last three calendar months."
			: "Your daily watch time for the last three calendar months."
		: "Your daily live classes for the last three calendar months.";

	return (
		<Card>
			<CardHeader>
				<CardTitle>Activity heatmap</CardTitle>
				<CardDescription>{description}</CardDescription>
			</CardHeader>
			<CardContent>
				<CalendarHeatmap
					data={data}
					blockSize={24}
					blockMargin={4}
					colors={{ scale: "var(--color-chart-5)" }}
					labels={{
						cellLabel: hasCourses
							? "{{date}}: {{value}} seconds activity"
							: "{{date}}: {{value}} classes attended",
					}}
					className="p-0"
				>
					<CalendarHeatmapBody>
						{({ activity: cell, dayIndex, weekIndex }) => (
							<CalendarHeatmapBlock
								activity={cell}
								dayIndex={dayIndex}
								weekIndex={weekIndex}
								tooltip={(day) => {
									const row = byDay.get(day.date);
									const classes = row?.classesAttended ?? 0;
									const classLabel = classes === 1 ? "class" : "classes";
									return (
										<>
											<p className="font-heading">
												{format(parseISO(day.date), "PPP")}
											</p>
											{hasCourses ? (
												<p className="text-foreground/70">
													{toMinutes(row?.watchSeconds ?? 0)} min watched
												</p>
											) : null}
											{hasProgram ? (
												<p className="text-foreground/70">
													{classes} {classLabel} attended
												</p>
											) : null}
										</>
									);
								}}
							/>
						)}
					</CalendarHeatmapBody>
					<CalendarHeatmapFooter>
						<CalendarHeatmapStat>
							{() => `${activeDays} active days in the last three months`}
						</CalendarHeatmapStat>
						<CalendarHeatmapLegend />
					</CalendarHeatmapFooter>
				</CalendarHeatmap>
			</CardContent>
		</Card>
	);
}
