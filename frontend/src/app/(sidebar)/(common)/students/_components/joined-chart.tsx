"use client";

import {
	format,
	startOfDay,
	startOfMonth,
	startOfWeek,
	subDays,
	subMonths,
	subWeeks,
} from "date-fns";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
	type ChartConfig,
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
} from "@/components/ui/chart";
import type { API_Returns } from "@/lib/api";

const periods = ["day", "week", "month"] as const;

const periodOptions = {
	day: { label: "Daily", count: 30, start: startOfDay, back: subDays },
	week: { label: "Weekly", count: 12, start: startOfWeek, back: subWeeks },
	month: { label: "Monthly", count: 12, start: startOfMonth, back: subMonths },
};

const chartConfig = {
	joined: { label: "Joined", color: "var(--chart-1)" },
} satisfies ChartConfig;

export function JoinedChart({
	students,
}: {
	students: API_Returns["core"]["student"]["list"];
}) {
	const [period, setPeriod] = useQueryState(
		"period",
		parseAsStringLiteral(periods).withDefault("month"),
	);
	const option = periodOptions[period];

	const counts = new Map<number, number>();
	for (const student of students) {
		const key = option.start(new Date(student.createdAt)).getTime();
		counts.set(key, (counts.get(key) ?? 0) + 1);
	}

	const current = option.start(new Date());
	const data = Array.from({ length: option.count }, (_, i) => {
		const date = option.back(current, option.count - 1 - i);
		return {
			label: format(date, period === "month" ? "MMM yy" : "d MMM"),
			joined: counts.get(date.getTime()) ?? 0,
		};
	});

	return (
		<>
			<ButtonGroup className="mb-4">
				{periods.map((value) => (
					<Button
						key={value}
						size="sm"
						variant={period === value ? "default" : "outline"}
						onClick={() => setPeriod(value)}
					>
						{periodOptions[value].label}
					</Button>
				))}
			</ButtonGroup>
			<ChartContainer config={chartConfig} className="h-40 w-full">
				<BarChart data={data}>
					<CartesianGrid vertical={false} />
					<XAxis dataKey="label" tickLine={false} axisLine={false} />
					<YAxis
						allowDecimals={false}
						width={28}
						tickLine={false}
						axisLine={false}
					/>
					<ChartTooltip content={<ChartTooltipContent />} />
					<Bar dataKey="joined" fill="var(--color-joined)" radius={4} />
				</BarChart>
			</ChartContainer>
		</>
	);
}
