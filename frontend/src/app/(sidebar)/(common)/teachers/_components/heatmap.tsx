"use client";

import { type Availability, dayKeys } from "backend/config";
import { addDays, addHours, format, startOfDay } from "date-fns";
import {
	DateHeatmap,
	DateHeatmapBlock,
	DateHeatmapBody,
	DateHeatmapLegend,
	type DateHourlyActivity,
} from "@/components/heatmap/date-heatmap";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import type { API_Returns } from "@/lib/api";

const listLimit = 10;

const hourLabels = Array.from({ length: 24 }, (_, hour) => `${hour}h`);

function leaveFill(count: number, total: number) {
	if (count === 0 || total === 0) return "var(--muted)";
	const opacity = Math.round(20 + Math.min(1, count / total) * 80);
	return `color-mix(in oklch, var(--destructive) ${opacity}%, transparent)`;
}

function toMinutes(time: string) {
	const [hours = "0", minutes = "0"] = time.split(":");
	return Number(hours) * 60 + Number(minutes);
}

function isWorking(
	availability: Availability | null,
	weekday: number,
	hour: number,
) {
	const config = availability?.[dayKeys[(weekday + 6) % 7] ?? "mon"];
	if (!config?.enabled) return false;
	return config.ranges.some(
		(range) =>
			toMinutes(range.start) < (hour + 1) * 60 &&
			toMinutes(range.end) > hour * 60,
	);
}

export function AvailabilityHeatmap({
	teachers,
}: {
	teachers: API_Returns["core"]["teacher"]["list"];
}) {
	const today = startOfDay(new Date());
	const todayKey = format(today, "yyyy-MM-dd");

	const names = new Map<string, { available: string[]; leave: string[] }>();
	const data: DateHourlyActivity[] = [];
	const leaveTotals = new Map<string, number>();

	for (let offset = -4; offset <= 4; offset++) {
		const day = addDays(today, offset);
		const date = format(day, "yyyy-MM-dd");
		for (let hour = 0; hour < 24; hour++) {
			const from = addHours(day, hour);
			const to = addHours(day, hour + 1);
			const available: string[] = [];
			const leave: string[] = [];

			for (const teacher of teachers) {
				if (!isWorking(teacher.availability, day.getDay(), hour)) continue;
				const name = teacher.user?.name ?? teacher.id;
				const onLeave = (teacher.leaves ?? []).some(
					(item) => item.start < to && item.end > from,
				);
				if (onLeave) leave.push(name);
				else available.push(name);
			}

			leaveTotals.set(date, (leaveTotals.get(date) ?? 0) + leave.length);
			names.set(`${date}:${hour}`, { available, leave });
			data.push({ date, hour, value: available.length });
		}
	}

	return (
		<DateHeatmap
			className="w-full max-w-full flex-row items-start p-0"
			data={data}
			dateFormat="EEE, d MMM"
			extraColumn={{
				label: "Avg",
				compute: (values, dates) =>
					dates.map(
						(date) =>
							values
								.filter((item) => item.date === date)
								.reduce((sum, item) => sum + item.value, 0) / 24,
					),
			}}
			maxValue={teachers.length}
			colors={{ empty: "var(--muted)", scale: "var(--chart-1)" }}
			blockSize={24}
			blockMargin={4}
			fontSize={13}
			labels={{
				hours: hourLabels,
				endHour: "24h",
				cellLabel: "{{date}} {{hour}}: {{value}} available",
				heatmapLabel: "Teacher availability by date and hour",
				legendLabel: "Availability legend",
				legendLevelLabel: "Availability level {{level}}",
			}}
		>
			<DateHeatmapBody
				className="min-w-0 flex-1"
				marker={{ date: todayKey, hour: new Date().getHours() }}
			>
				{({ activity, dateIndex }) => {
					const dayLeave = leaveTotals.get(activity.date) ?? 0;
					const leaveCount =
						activity.extra === "column"
							? dayLeave / 24
							: (names.get(`${activity.date}:${activity.hour}`)?.leave.length ??
								0);
					const cell =
						dayLeave > 0 ? (
							<g>
								<DateHeatmapBlock
									activity={activity}
									dateIndex={dateIndex}
									half="start"
								/>
								<DateHeatmapBlock
									activity={activity}
									dateIndex={dateIndex}
									half="end"
									style={{ fill: leaveFill(leaveCount, teachers.length) }}
								/>
							</g>
						) : (
							<DateHeatmapBlock activity={activity} dateIndex={dateIndex} />
						);
					if (activity.extra === "column") {
						return (
							<Tooltip>
								<TooltipTrigger asChild>{cell}</TooltipTrigger>
								<TooltipContent className="flex-col items-start">
									<p>
										{format(new Date(`${activity.date}T00:00`), "EEEE, d MMM")}
									</p>
									<p>
										Average: {activity.value.toFixed(1)} teachers available per
										hour
									</p>
									{dayLeave > 0 && (
										<p>On leave: {leaveCount.toFixed(1)} teachers per hour</p>
									)}
								</TooltipContent>
							</Tooltip>
						);
					}
					const people = names.get(`${activity.date}:${activity.hour}`);
					return (
						<Tooltip>
							<TooltipTrigger asChild>{cell}</TooltipTrigger>
							<TooltipContent className="flex-col items-start">
								<p>
									{format(new Date(`${activity.date}T00:00`), "EEEE, d MMM")}{" "}
									{String(activity.hour).padStart(2, "0")}:00
								</p>
								<p>
									Available ({people?.available.length ?? 0}):{" "}
									{people?.available.slice(0, listLimit).join(", ")}
									{(people?.available.length ?? 0) > listLimit &&
										` +${(people?.available.length ?? 0) - listLimit} more`}
								</p>
								{(people?.leave.length ?? 0) > 0 && (
									<p>
										On leave ({people?.leave.length}):{" "}
										{people?.leave.slice(0, listLimit).join(", ")}
										{(people?.leave.length ?? 0) > listLimit &&
											` +${(people?.leave.length ?? 0) - listLimit} more`}
									</p>
								)}
							</TooltipContent>
						</Tooltip>
					);
				}}
			</DateHeatmapBody>
			<DateHeatmapLegend
				className="ml-0 shrink-0 flex-col-reverse"
				labels={{ less: "None", more: "All" }}
			/>
		</DateHeatmap>
	);
}
