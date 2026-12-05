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

export function ActivityHeatmap({ activity }: { activity: ActivityRow[] }) {
	const byDay = new Map(activity.map((row) => [row.day, row.watchSeconds]));
	const end = new Date();
	end.setUTCHours(0, 0, 0, 0);
	const data = Array.from({ length: 365 }, (_, index) => {
		const date = new Date(end);
		date.setUTCDate(end.getUTCDate() - (364 - index));
		const day = getUtcDay(date);
		return { date: day, value: byDay.get(day) ?? 0 };
	});
	const activeDays = data.filter((cell) => cell.value > 0).length;

	return (
		<Card>
			<CardHeader>
				<CardTitle>Activity heatmap</CardTitle>
				<CardDescription>
					Your watch time for every day of the last year.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<CalendarHeatmap
					data={data}
					colors={{ scale: "var(--color-chart-5)" }}
					labels={{ cellLabel: "{{date}}: {{value}} seconds watched" }}
					className="p-0"
				>
					<CalendarHeatmapBody>
						{({ activity: cell, dayIndex, weekIndex }) => (
							<CalendarHeatmapBlock
								activity={cell}
								dayIndex={dayIndex}
								weekIndex={weekIndex}
								tooltip={(day) => (
									<>
										<p className="font-heading">
											{format(parseISO(day.date), "PPP")}
										</p>
										<p className="text-foreground/70">
											{toMinutes(day.value)} min watched
										</p>
									</>
								)}
							/>
						)}
					</CalendarHeatmapBody>
					<CalendarHeatmapFooter>
						<CalendarHeatmapStat>
							{() => `${activeDays} active days this year`}
						</CalendarHeatmapStat>
						<CalendarHeatmapLegend />
					</CalendarHeatmapFooter>
				</CalendarHeatmap>
			</CardContent>
		</Card>
	);
}
