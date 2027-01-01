"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { parseAsInteger, useQueryState } from "nuqs";
import {
	Bar,
	BarChart,
	CartesianGrid,
	Line,
	LineChart,
	XAxis,
	YAxis,
} from "recharts";
import { getRelateTime } from "utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { Spinner } from "@/components/ui/spinner";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { api } from "@/hooks/api";

const activityConfig = {
	activeStudents: { label: "Active students", color: "var(--chart-1)" },
	watchMinutes: { label: "Watch minutes", color: "var(--chart-2)" },
	videoClicks: { label: "Video clicks", color: "var(--chart-3)" },
	quizSubmits: { label: "Quiz submits", color: "var(--chart-4)" },
	classesAttended: { label: "Classes attended", color: "var(--chart-5)" },
} satisfies ChartConfig;

const sparkConfig = {
	value: { label: "Activity", color: "var(--chart-1)" },
} satisfies ChartConfig;

const idleOptions = [
	{ label: "All", value: 0 },
	{ label: "7+ days idle", value: 7 },
	{ label: "14+ days idle", value: 14 },
	{ label: "30+ days idle", value: 30 },
];

function PlatformActivity({ days }: { days: number }) {
	const { data = [], isPending } = useQuery(
		api.dashboard.activity.queryOptions({ input: { days } }),
	);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Student activity</CardTitle>
				<CardDescription>
					Daily usage of the student app for the last {days} days
				</CardDescription>
			</CardHeader>
			<CardContent>
				{isPending && <Skeleton className="h-64 w-full" />}
				{!isPending && data.length === 0 && (
					<Empty>
						<EmptyTitle>No activity</EmptyTitle>
						<EmptyDescription>
							Nothing was recorded in this date range.
						</EmptyDescription>
					</Empty>
				)}
				{data.length > 0 && (
					<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
						<ChartContainer config={activityConfig} className="h-64 w-full">
							<LineChart data={data}>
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
									dataKey="activeStudents"
									stroke="var(--color-activeStudents)"
									strokeWidth={2}
									dot={false}
								/>
								<Line
									type="monotone"
									dataKey="watchMinutes"
									stroke="var(--color-watchMinutes)"
									strokeWidth={2}
									dot={false}
								/>
							</LineChart>
						</ChartContainer>
						<ChartContainer config={activityConfig} className="h-64 w-full">
							<BarChart data={data}>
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
								<Bar
									dataKey="videoClicks"
									stackId="a"
									fill="var(--color-videoClicks)"
								/>
								<Bar
									dataKey="quizSubmits"
									stackId="a"
									fill="var(--color-quizSubmits)"
								/>
								<Bar
									dataKey="classesAttended"
									stackId="a"
									fill="var(--color-classesAttended)"
								/>
							</BarChart>
						</ChartContainer>
					</div>
				)}
			</CardContent>
		</Card>
	);
}

export function StudentActivityTable({
	compact = false,
}: {
	compact?: boolean;
}) {
	const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(0));
	const [idle, setIdle] = useQueryState("idle", parseAsInteger.withDefault(0));

	const { data, isPending, isFetching } = useQuery({
		...api.dashboard.students.queryOptions({
			input: { page, idleDays: idle || undefined },
		}),
		placeholderData: keepPreviousData,
	});

	const rows = data?.rows ?? [];
	const total = data?.total ?? 0;
	const pageSize = data?.pageSize ?? 20;
	const lastPage = Math.max(Math.ceil(total / pageSize) - 1, 0);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Students</CardTitle>
				<CardDescription>
					{total} students, most recently active first. Bars show the last 14
					days.
				</CardDescription>
				<CardAction>
					<ButtonGroup>
						{isFetching && (
							<Button variant="outline" size="sm" disabled>
								<Spinner />
							</Button>
						)}
						{idleOptions.map((option) => (
							<Button
								key={option.value}
								size="sm"
								variant={idle === option.value ? "default" : "outline"}
								onClick={() => {
									setIdle(option.value || null);
									setPage(null);
								}}
							>
								{option.label}
							</Button>
						))}
					</ButtonGroup>
				</CardAction>
			</CardHeader>
			<CardContent>
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Student</TableHead>
							<TableHead>Program</TableHead>
							{!compact && <TableHead>Courses</TableHead>}
							{!compact && <TableHead>Last 14 days</TableHead>}
							<TableHead>Last activity</TableHead>
							<TableHead>Streak</TableHead>
							<TableHead>Points</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{isPending &&
							Array.from({ length: 5 }, (_, i) => (
								<TableRow key={i as number}>
									<TableCell colSpan={compact ? 5 : 7}>
										<Skeleton className="h-8 w-full" />
									</TableCell>
								</TableRow>
							))}
						{rows.map((row) => (
							<TableRow key={row.id}>
								<TableCell>
									<Button variant="link" asChild className="h-auto p-0">
										<Link href={`/students/${row.id}` as "/"}>
											<Avatar size="sm">
												<AvatarImage
													src={row.image ?? undefined}
													alt={row.name}
												/>
												<AvatarFallback>{row.name[0]}</AvatarFallback>
											</Avatar>
											{row.name}
										</Link>
									</Button>
								</TableCell>
								<TableCell>
									{row.programName && (
										<Badge variant="secondary">{row.programName}</Badge>
									)}
								</TableCell>
								{!compact && <TableCell>{row.courses}</TableCell>}
								{!compact && (
									<TableCell>
										<ChartContainer config={sparkConfig} className="h-8 w-28">
											<BarChart data={row.activity}>
												<Bar
													dataKey="value"
													fill="var(--color-value)"
													radius={1}
												/>
											</BarChart>
										</ChartContainer>
									</TableCell>
								)}
								<TableCell>
									{row.lastActivity && (
										<span title={format(new Date(row.lastActivity), "PPp")}>
											{getRelateTime(new Date(row.lastActivity))} ago
										</span>
									)}
									{!row.lastActivity && (
										<Badge variant="outline">Never active</Badge>
									)}
								</TableCell>
								<TableCell>{row.streak}</TableCell>
								<TableCell>{row.points.toLocaleString()}</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
				{!isPending && rows.length === 0 && (
					<Empty>
						<EmptyTitle>No students</EmptyTitle>
						<EmptyDescription>No student matches this filter.</EmptyDescription>
					</Empty>
				)}
			</CardContent>
			<CardContent>
				<ButtonGroup>
					<Button
						variant="outline"
						size="sm"
						disabled={page <= 0}
						onClick={() => setPage(page - 1 || null)}
					>
						<ChevronLeftIcon />
						Previous
					</Button>
					<Button variant="outline" size="sm" disabled>
						Page {page + 1} of {lastPage + 1}
					</Button>
					<Button
						variant="outline"
						size="sm"
						disabled={page >= lastPage}
						onClick={() => setPage(page + 1)}
					>
						Next
						<ChevronRightIcon />
					</Button>
				</ButtonGroup>
			</CardContent>
		</Card>
	);
}

export function DashboardStudents({ days }: { days: number }) {
	return (
		<div className="flex flex-col gap-4">
			<PlatformActivity days={days} />
			<StudentActivityTable />
		</div>
	);
}
