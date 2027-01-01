"use client";

import { useQuery } from "@tanstack/react-query";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { formatMoney } from "utils";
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
import { Empty, EmptyDescription, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { api } from "@/hooks/api";

function RevenueChart({
	title,
	source,
	days,
	daily,
	isPending,
}: {
	title: string;
	source: "program" | "course";
	days: number;
	daily: { date: string; source: string; currency: string; amount: number }[];
	isPending: boolean;
}) {
	const rows = daily.filter((row) => row.source === source);
	const currencies = [...new Set(rows.map((row) => row.currency))];
	const config = Object.fromEntries(
		currencies.map((currency, i) => [
			currency,
			{ label: currency, color: `var(--chart-${(i % 5) + 1})` },
		]),
	) satisfies ChartConfig;

	const byDate = new Map<string, Record<string, string | number>>();
	for (const row of rows) {
		byDate.set(row.date, {
			...byDate.get(row.date),
			date: row.date,
			[row.currency]: row.amount,
		});
	}
	const chartData = [...byDate.values()];

	return (
		<Card>
			<CardHeader>
				<CardTitle>{title}</CardTitle>
				<CardDescription>Last {days} days</CardDescription>
			</CardHeader>
			<CardContent>
				{isPending && <Skeleton className="h-64 w-full" />}
				{!isPending && chartData.length === 0 && (
					<Empty>
						<EmptyTitle>No payments</EmptyTitle>
						<EmptyDescription>
							No payments were received in this date range.
						</EmptyDescription>
					</Empty>
				)}
				{chartData.length > 0 && (
					<ChartContainer config={config} className="h-64 w-full">
						<LineChart data={chartData}>
							<CartesianGrid vertical={false} />
							<XAxis
								dataKey="date"
								tickLine={false}
								axisLine={false}
								minTickGap={32}
							/>
							<YAxis
								allowDecimals={false}
								tickLine={false}
								axisLine={false}
								width={48}
							/>
							<ChartTooltip content={<ChartTooltipContent />} />
							{currencies.map((currency) => (
								<Line
									key={currency}
									type="monotone"
									dataKey={currency}
									stroke={`var(--color-${currency})`}
									strokeWidth={2}
									dot
								/>
							))}
						</LineChart>
					</ChartContainer>
				)}
			</CardContent>
		</Card>
	);
}

export function DashboardRevenue({ days }: { days: number }) {
	const { data, isPending } = useQuery(
		api.dashboard.revenue.queryOptions({ input: { days } }),
	);

	const receivables = data?.receivables ?? [];
	const daily = data?.daily ?? [];

	return (
		<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
			<RevenueChart
				title="Program revenue"
				source="program"
				days={days}
				daily={daily}
				isPending={isPending}
			/>
			<RevenueChart
				title="Course revenue"
				source="course"
				days={days}
				daily={daily}
				isPending={isPending}
			/>
			<Card>
				<CardHeader>
					<CardTitle>Billed and pending</CardTitle>
					<CardDescription>All time, by source and currency</CardDescription>
				</CardHeader>
				<CardContent>
					{isPending && <Skeleton className="h-40 w-full" />}
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Source</TableHead>
								<TableHead>Billed</TableHead>
								<TableHead>Collected</TableHead>
								<TableHead>Remaining</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{receivables.map((row) => (
								<TableRow key={`${row.source}-${row.currency}`}>
									<TableCell className="capitalize">{row.source}</TableCell>
									<TableCell>{formatMoney(row.billed, row.currency)}</TableCell>
									<TableCell>
										{formatMoney(row.billed - row.remaining, row.currency)}
									</TableCell>
									<TableCell>
										{formatMoney(row.remaining, row.currency)}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</CardContent>
			</Card>
		</div>
	);
}
