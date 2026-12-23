"use client";

import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { formatHoursMinutes, getRelateTime } from "utils";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	type ChartConfig,
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/hooks/api";
import { snakeToTitleCase } from "@/lib/utils";

const watchConfig = {
	minutes: { label: "Watch time (min)", color: "var(--chart-1)" },
} satisfies ChartConfig;

const pointsConfig = {
	points: { label: "Points", color: "var(--chart-2)" },
} satisfies ChartConfig;

function Stat({ label, value }: { label: string; value: string | number }) {
	return (
		<Card size="sm">
			<CardHeader>
				<CardDescription>{label}</CardDescription>
				<CardTitle className="text-2xl">{value}</CardTitle>
			</CardHeader>
		</Card>
	);
}

export function StudentAnalytics({ studentId }: { studentId: string }) {
	const { data, isPending } = useQuery(
		api.core.student.analytics.queryOptions({ input: { id: studentId } }),
	);

	if (isPending) return <Skeleton className="h-96 w-full" />;
	if (!data)
		return <p className="text-muted-foreground">No analytics found.</p>;

	const watchData = data.activity.map((row) => ({
		day: row.day,
		minutes: Math.round(row.watchSeconds / 60),
	}));
	const pointsData = data.pointsBreakdown.map((row) => ({
		type: snakeToTitleCase(row.type) ?? row.type,
		points: row.points,
	}));
	const activeDays = data.activity.filter(
		(row) =>
			row.watchSeconds > 0 ||
			row.videoClicks > 0 ||
			row.quizSubmits > 0 ||
			row.classesAttended > 0,
	).length;
	const totalMinutes = Math.round(
		data.activity.reduce((sum, row) => sum + row.watchSeconds, 0) / 60,
	);
	const classesAttended = data.activity.reduce(
		(sum, row) => sum + row.classesAttended,
		0,
	);

	return (
		<div className="flex flex-col gap-4">
			<div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
				<Stat label="Points" value={data.points} />
				<Stat label="Streak (days)" value={data.streak} />
				<Stat label="Active days (90d)" value={activeDays} />
				<Stat
					label="Watch time (90d)"
					value={formatHoursMinutes(totalMinutes)}
				/>
				<Stat label="Classes attended (90d)" value={classesAttended} />
			</div>
			<p className="text-muted-foreground text-sm">
				{data.lastActivity
					? `Last active ${getRelateTime(data.lastActivity)} ago`
					: "No activity yet"}
			</p>
			<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Daily watch time</CardTitle>
						<CardDescription>
							Minutes watched per day, last 90 days
						</CardDescription>
					</CardHeader>
					<CardContent>
						{watchData.length === 0 ? (
							<p className="text-muted-foreground text-sm">
								No watch activity.
							</p>
						) : (
							<ChartContainer config={watchConfig} className="h-64 w-full">
								<BarChart data={watchData}>
									<CartesianGrid vertical={false} />
									<XAxis
										dataKey="day"
										tickLine={false}
										axisLine={false}
										minTickGap={32}
									/>
									<YAxis tickLine={false} axisLine={false} width={32} />
									<ChartTooltip content={<ChartTooltipContent />} />
									<Bar
										dataKey="minutes"
										fill="var(--color-minutes)"
										radius={3}
									/>
								</BarChart>
							</ChartContainer>
						)}
					</CardContent>
				</Card>
				<Card>
					<CardHeader>
						<CardTitle>Points by source</CardTitle>
						<CardDescription>Where the points came from</CardDescription>
					</CardHeader>
					<CardContent>
						{pointsData.length === 0 ? (
							<p className="text-muted-foreground text-sm">No points yet.</p>
						) : (
							<ChartContainer config={pointsConfig} className="h-64 w-full">
								<BarChart data={pointsData} layout="vertical">
									<CartesianGrid horizontal={false} />
									<YAxis
										dataKey="type"
										type="category"
										tickLine={false}
										axisLine={false}
										width={120}
									/>
									<XAxis type="number" tickLine={false} axisLine={false} />
									<ChartTooltip content={<ChartTooltipContent />} />
									<Bar dataKey="points" fill="var(--color-points)" radius={3} />
								</BarChart>
							</ChartContainer>
						)}
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
