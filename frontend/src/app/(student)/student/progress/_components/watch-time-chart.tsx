"use client";

import { getUtcDay } from "backend/config";
import { format } from "date-fns";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import {
	type ChartConfig,
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
} from "design/ui/chart";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import type { API_Returns } from "@/lib/api";

type ActivityRow = API_Returns["student"]["getActivity"][number];

const chartConfig = {
	minutes: {
		label: "Minutes watched: ㅤ ",
		color: "var(--chart-2)",
	},
} satisfies ChartConfig;

function getRecentDays(activity: ActivityRow[], count: number) {
	const byDay = new Map(activity.map((row) => [row.day, row]));
	const now = new Date();

	return Array.from({ length: count }, (_, index) => {
		const date = new Date(now);
		date.setUTCDate(date.getUTCDate() - (count - 1 - index));
		const day = getUtcDay(date);
		const seconds = byDay.get(day)?.watchSeconds ?? 0;

		return {
			day,
			label: format(new Date(`${day}T00:00:00`), "MMM d"),
			minutes: Math.round(seconds / 60),
		};
	});
}

export function WatchTimeChart({ activity }: { activity: ActivityRow[] }) {
	const data = getRecentDays(activity, 14);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Watch time</CardTitle>
				<CardDescription>
					Minutes watched over the last 14 days.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<ChartContainer
					config={chartConfig}
					className="aspect-auto h-64 w-full"
				>
					<BarChart accessibilityLayer data={data}>
						<CartesianGrid vertical={false} />
						<XAxis
							dataKey="label"
							tickLine={false}
							axisLine={false}
							tickMargin={8}
							minTickGap={16}
						/>
						<YAxis
							allowDecimals={false}
							axisLine={false}
							tickLine={false}
							width={32}
						/>
						<ChartTooltip cursor={false} content={<ChartTooltipContent />} />
						<Bar dataKey="minutes" fill="var(--color-minutes)" />
					</BarChart>
				</ChartContainer>
			</CardContent>
		</Card>
	);
}
