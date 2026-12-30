"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
	Bar,
	BarChart,
	CartesianGrid,
	Line,
	LineChart,
	XAxis,
	YAxis,
} from "recharts";
import { formatMoney } from "utils";
import { BadgeGroup } from "@/components/custom/badge-group";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
	Card,
	CardAction,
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
import { snakeToTitleCase } from "@/lib/utils";
import { CourseLearningAnalytics } from "./analytics-learning";

const enrollmentConfig = {
	count: { label: "New enrollments", color: "var(--chart-1)" },
	cumulative: { label: "Total enrolled", color: "var(--chart-2)" },
} satisfies ChartConfig;

const paidOrdersConfig = {
	orders: { label: "Paid orders", color: "var(--chart-3)" },
} satisfies ChartConfig;

const orderStatusConfig = {
	count: { label: "Orders", color: "var(--chart-4)" },
} satisfies ChartConfig;

function Stat({
	label,
	value,
	hint,
}: {
	label: string;
	value: string | number;
	hint?: string;
}) {
	return (
		<Card size="sm">
			<CardHeader>
				<CardDescription>{label}</CardDescription>
				<CardTitle className="text-2xl">{value}</CardTitle>
				{hint && <CardDescription>{hint}</CardDescription>}
			</CardHeader>
		</Card>
	);
}

export function CourseAnalytics({ courseId }: { courseId: string }) {
	const [view, setView] = useState<"daily" | "cumulative">("daily");
	const { data, isPending } = useQuery(
		api.core.course.analytics.queryOptions({ input: { id: courseId } }),
	);

	if (isPending) return <Skeleton className="h-96 w-full" />;
	if (!data) {
		return (
			<Empty>
				<EmptyTitle>No analytics found</EmptyTitle>
				<EmptyDescription>
					Analytics could not be loaded for this course.
				</EmptyDescription>
			</Empty>
		);
	}

	const { summary, enrollments, revenueByCurrency, orders } = data;
	const completionRate =
		summary.total > 0
			? Math.round((summary.completed / summary.total) * 100)
			: 0;
	const lineKey = view === "daily" ? "count" : "cumulative";
	const lineStroke =
		view === "daily" ? "var(--color-count)" : "var(--color-cumulative)";
	const lineDescription =
		view === "daily"
			? "New enrollments per day"
			: "Cumulative enrolled students over time";
	const dailyVariant = view === "daily" ? "default" : "outline";
	const cumulativeVariant = view === "cumulative" ? "default" : "outline";
	const orderStatuses = orders.byStatus.map((row) => ({
		status: snakeToTitleCase(row.status) ?? row.status,
		count: row.count,
	}));

	return (
		<div className="mt-2 flex flex-col gap-4">
			<div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
				<Stat label="Enrolled" value={summary.total} />
				<Stat label="Active" value={summary.active} />
				<Stat label="Expired" value={summary.expired} />
				<Stat
					label="Completed"
					value={summary.completed}
					hint={`${completionRate}% completion rate`}
				/>
				<Stat
					label="Checkout / Manual"
					value={`${summary.checkout} / ${summary.manual}`}
				/>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Enrollments</CardTitle>
					<CardDescription>{lineDescription}</CardDescription>
					<CardAction>
						<ButtonGroup>
							<Button
								size="sm"
								variant={dailyVariant}
								onClick={() => setView("daily")}
							>
								Daily
							</Button>
							<Button
								size="sm"
								variant={cumulativeVariant}
								onClick={() => setView("cumulative")}
							>
								Cumulative
							</Button>
						</ButtonGroup>
					</CardAction>
				</CardHeader>
				<CardContent>
					{enrollments.length === 0 && (
						<Empty>
							<EmptyTitle>No enrollments yet</EmptyTitle>
							<EmptyDescription>
								Enrollment counts will appear once students join this course.
							</EmptyDescription>
						</Empty>
					)}
					{enrollments.length > 0 && (
						<ChartContainer config={enrollmentConfig} className="h-64 w-full">
							<LineChart data={enrollments}>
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
									width={32}
								/>
								<ChartTooltip content={<ChartTooltipContent />} />
								<Line
									type="monotone"
									dataKey={lineKey}
									stroke={lineStroke}
									strokeWidth={2}
									dot
								/>
							</LineChart>
						</ChartContainer>
					)}
				</CardContent>
			</Card>

			<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Revenue & receivables</CardTitle>
						<CardDescription>
							Billed, collected, and remaining balances across enrolled students
						</CardDescription>
					</CardHeader>
					<CardContent>
						{revenueByCurrency.length === 0 && (
							<Empty>
								<EmptyTitle>No billing data yet</EmptyTitle>
								<EmptyDescription>
									Totals appear once students are enrolled.
								</EmptyDescription>
							</Empty>
						)}
						{revenueByCurrency.length > 0 && (
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Currency</TableHead>
										<TableHead>Billed</TableHead>
										<TableHead>Collected</TableHead>
										<TableHead>Remaining</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{revenueByCurrency.map((row) => (
										<TableRow key={row.currency}>
											<TableCell>{row.currency}</TableCell>
											<TableCell>
												{formatMoney(row.billed, row.currency)}
											</TableCell>
											<TableCell>
												{formatMoney(row.collected, row.currency)}
											</TableCell>
											<TableCell>
												{formatMoney(row.remaining, row.currency)}
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						)}
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Checkout orders</CardTitle>
						<CardDescription>
							Orders containing this course by status, coupons, and
							complimentary items
						</CardDescription>
						<CardAction>
							<BadgeGroup>
								<Badge variant="outline">Coupons: {orders.couponOrders}</Badge>
								<Badge variant="outline">
									Complimentary: {orders.complimentaryOrders}
								</Badge>
							</BadgeGroup>
						</CardAction>
					</CardHeader>
					<CardContent>
						{orderStatuses.length === 0 && (
							<Empty>
								<EmptyTitle>No checkout orders yet</EmptyTitle>
								<EmptyDescription>
									Checkout orders for this course will appear here.
								</EmptyDescription>
							</Empty>
						)}
						{orderStatuses.length > 0 && (
							<ChartContainer
								config={orderStatusConfig}
								className="h-48 w-full"
							>
								<BarChart data={orderStatuses}>
									<CartesianGrid vertical={false} />
									<XAxis dataKey="status" tickLine={false} axisLine={false} />
									<YAxis
										allowDecimals={false}
										tickLine={false}
										axisLine={false}
										width={32}
									/>
									<ChartTooltip content={<ChartTooltipContent />} />
									<Bar dataKey="count" fill="var(--color-count)" radius={3} />
								</BarChart>
							</ChartContainer>
						)}
					</CardContent>
				</Card>
			</div>

			{orders.dailyPaid.length > 0 && (
				<Card>
					<CardHeader>
						<CardTitle>Paid checkout orders over time</CardTitle>
						<CardDescription>
							Paid orders containing this course by payment date
						</CardDescription>
					</CardHeader>
					<CardContent>
						<ChartContainer config={paidOrdersConfig} className="h-56 w-full">
							<LineChart data={orders.dailyPaid}>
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
									width={32}
								/>
								<ChartTooltip content={<ChartTooltipContent />} />
								<Line
									type="monotone"
									dataKey="orders"
									stroke="var(--color-orders)"
									strokeWidth={2}
									dot
								/>
							</LineChart>
						</ChartContainer>
					</CardContent>
				</Card>
			)}

			<CourseLearningAnalytics data={data} />
		</div>
	);
}
