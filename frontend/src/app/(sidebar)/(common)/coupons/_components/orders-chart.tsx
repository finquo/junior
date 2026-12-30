"use client";

import { eachDayOfInterval, format, max, min, startOfDay } from "date-fns";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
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
	ChartLegend,
	ChartLegendContent,
	ChartTooltip,
	ChartTooltipContent,
} from "@/components/ui/chart";
import type { API_Returns } from "@/lib/api";

type OrderRecord = API_Returns["core"]["coupon"]["usage"]["orders"][number];

const chartConfig = {
	paid: { label: "Paid", color: "var(--chart-1)" },
	total: { label: "All orders", color: "var(--chart-2)" },
} satisfies ChartConfig;

export function OrdersChart({ orders }: { orders: OrderRecord[] }) {
	if (orders.length === 0) return null;

	const paidByDay = new Map<string, number>();
	const totalByDay = new Map<string, number>();
	const dates: Date[] = [];

	for (const order of orders) {
		const created = startOfDay(new Date(order.createdAt));
		const createdKey = format(created, "yyyy-MM-dd");
		totalByDay.set(createdKey, (totalByDay.get(createdKey) ?? 0) + 1);
		dates.push(created);

		if (order.status === "paid") {
			const paid = startOfDay(new Date(order.paidAt ?? order.createdAt));
			const paidKey = format(paid, "yyyy-MM-dd");
			paidByDay.set(paidKey, (paidByDay.get(paidKey) ?? 0) + 1);
			dates.push(paid);
		}
	}

	const start = min(dates);
	const end = max([...dates, startOfDay(new Date())]);
	const data = eachDayOfInterval({ start, end }).map((day) => {
		const key = format(day, "yyyy-MM-dd");
		return {
			day: format(day, "MMM d"),
			fullDate: format(day, "PP"),
			paid: paidByDay.get(key) ?? 0,
			total: totalByDay.get(key) ?? 0,
		};
	});

	return (
		<Card size="sm">
			<CardHeader>
				<CardTitle>Purchase history</CardTitle>
				<CardDescription>
					Daily purchase count across the lifetime of this coupon.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<ChartContainer config={chartConfig} className="h-64 w-full">
					<LineChart data={data}>
						<CartesianGrid vertical={false} />
						<XAxis
							dataKey="day"
							tickLine={false}
							axisLine={false}
							minTickGap={32}
						/>
						<YAxis
							tickLine={false}
							axisLine={false}
							allowDecimals={false}
							width={32}
						/>
						<ChartTooltip
							content={
								<ChartTooltipContent
									labelFormatter={(_value, payload) =>
										String(payload?.[0]?.payload?.fullDate ?? "")
									}
								/>
							}
						/>
						<ChartLegend content={<ChartLegendContent />} />
						<Line
							type="monotone"
							dataKey="total"
							stroke="var(--color-total)"
							strokeWidth={2}
							strokeDasharray="4 4"
							dot
						/>
						<Line
							type="monotone"
							dataKey="paid"
							stroke="var(--color-paid)"
							strokeWidth={2}
							dot
						/>
					</LineChart>
				</ChartContainer>
			</CardContent>
		</Card>
	);
}
