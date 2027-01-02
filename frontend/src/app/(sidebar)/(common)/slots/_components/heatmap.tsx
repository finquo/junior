"use client";

import { addDays, addHours, format, startOfDay } from "date-fns";
import { BadgeGroup } from "@/components/custom/badge-group";
import {
	DateHeatmap,
	DateHeatmapBlock,
	DateHeatmapBody,
	type DateHourlyActivity,
} from "@/components/heatmap/date-heatmap";
import { Badge } from "@/components/ui/badge";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import type { API_Returns } from "@/lib/api";
import { snakeToTitleCase } from "@/lib/utils";

type SlotStatus = API_Returns["core"]["slot"]["list"][number]["status"];

// Same hues as the badges in the status column of the slots table
const statusVariant = {
	scheduled: "info",
	started: "success",
	rescheduled: "warning",
	request_reschedule: "destructive",
	attended: "secondary",
} as const satisfies Record<SlotStatus, string>;

const statusFill: Record<SlotStatus, string> = {
	scheduled: "var(--color-sky-500)",
	started: "var(--color-emerald-500)",
	rescheduled: "var(--color-amber-500)",
	request_reschedule: "var(--destructive)",
	attended: "var(--secondary)",
};

const statuses = Object.keys(statusFill) as SlotStatus[];

type StatusGroups = { status: SlotStatus; sessions: string[] }[];

// 0 or 1 status: one tile, 2 statuses: two halves, 3+ statuses: four quarters
function StatusTiles({
	activity,
	dateIndex,
	byStatus,
}: {
	activity: React.ComponentProps<typeof DateHeatmapBlock>["activity"];
	dateIndex: number;
	byStatus: StatusGroups;
}) {
	const [first, second] = byStatus;

	if (first && second && byStatus.length === 2) {
		return (
			<g>
				<DateHeatmapBlock
					activity={activity}
					dateIndex={dateIndex}
					half="start"
					style={{ fill: statusFill[first.status] }}
				/>
				<DateHeatmapBlock
					activity={activity}
					dateIndex={dateIndex}
					half="end"
					style={{ fill: statusFill[second.status] }}
				/>
			</g>
		);
	}

	if (byStatus.length > 2) {
		return (
			<g>
				{([0, 1, 2, 3] as const).map((quarter) => {
					const group = byStatus[quarter];
					const fill = group ? statusFill[group.status] : "var(--muted)";
					return (
						<DateHeatmapBlock
							key={quarter}
							activity={activity}
							dateIndex={dateIndex}
							quarter={quarter}
							style={{ fill }}
						/>
					);
				})}
			</g>
		);
	}

	return (
		<DateHeatmapBlock
			activity={activity}
			dateIndex={dateIndex}
			style={first && { fill: statusFill[first.status] }}
		/>
	);
}

const listLimit = 10;

const hourLabels = Array.from({ length: 24 }, (_, hour) => `${hour}h`);

export function SlotsHeatmap({
	slots,
}: {
	slots: API_Returns["core"]["slot"]["list"];
}) {
	const today = startOfDay(new Date());
	const todayKey = format(today, "yyyy-MM-dd");

	const groups = new Map<
		string,
		{ status: SlotStatus; sessions: string[] }[]
	>();
	const data: DateHourlyActivity[] = [];

	for (let offset = -4; offset <= 4; offset++) {
		const day = addDays(today, offset);
		const date = format(day, "yyyy-MM-dd");
		for (let hour = 0; hour < 24; hour++) {
			const from = addHours(day, hour);
			const to = addHours(day, hour + 1);
			const inHour = slots.filter(
				(slot) =>
					new Date(slot.startTime) < to &&
					new Date(slot.expectedEndTime) > from,
			);

			const byStatus = statuses
				.map((status) => ({
					status,
					sessions: inHour
						.filter((slot) => slot.status === status)
						.map(
							(slot) =>
								`${slot.lesson?.name ?? slot.lessonId} · ${slot.student?.user?.name ?? slot.studentId} with ${slot.teacher?.user?.name ?? slot.teacherId}`,
						),
				}))
				.filter((group) => group.sessions.length > 0);

			groups.set(`${date}:${hour}`, byStatus);
			data.push({ date, hour, value: inHour.length });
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
			colors={{ empty: "var(--muted)", scale: "var(--chart-1)" }}
			blockSize={24}
			blockMargin={4}
			fontSize={13}
			labels={{
				hours: hourLabels,
				endHour: "24h",
				cellLabel: "{{date}} {{hour}}: {{value}} sessions",
				heatmapLabel: "Sessions by date and hour",
				legendLabel: "Sessions legend",
				legendLevelLabel: "Sessions level {{level}}",
			}}
		>
			<DateHeatmapBody
				className="min-w-0 flex-1"
				marker={{ date: todayKey, hour: new Date().getHours() }}
			>
				{({ activity, dateIndex }) => {
					if (activity.extra === "column") {
						return (
							<Tooltip>
								<TooltipTrigger asChild>
									<DateHeatmapBlock activity={activity} dateIndex={dateIndex} />
								</TooltipTrigger>
								<TooltipContent className="flex-col items-start">
									<p>
										{format(new Date(`${activity.date}T00:00`), "EEEE, d MMM")}
									</p>
									<p>Average: {activity.value.toFixed(1)} sessions per hour</p>
								</TooltipContent>
							</Tooltip>
						);
					}

					const byStatus =
						groups.get(`${activity.date}:${activity.hour}`) ?? [];

					const cell = StatusTiles({ activity, dateIndex, byStatus });

					return (
						<Tooltip>
							<TooltipTrigger asChild>{cell}</TooltipTrigger>
							<TooltipContent className="flex-col items-start">
								<p>
									{format(new Date(`${activity.date}T00:00`), "EEEE, d MMM")}{" "}
									{String(activity.hour).padStart(2, "0")}:00
								</p>
								<p>Sessions ({activity.value})</p>
								{byStatus.map((group) => (
									<p key={group.status}>
										{snakeToTitleCase(group.status)} ({group.sessions.length}):{" "}
										{group.sessions.slice(0, listLimit).join(", ")}
										{group.sessions.length > listLimit &&
											` +${group.sessions.length - listLimit} more`}
									</p>
								))}
							</TooltipContent>
						</Tooltip>
					);
				}}
			</DateHeatmapBody>
			<BadgeGroup className="shrink-0 flex-col">
				{statuses.map((status) => (
					<Badge key={status} variant={statusVariant[status]}>
						{snakeToTitleCase(status)}
					</Badge>
				))}
			</BadgeGroup>
		</DateHeatmap>
	);
}
