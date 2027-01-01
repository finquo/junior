"use client";

import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { ArrowRightIcon, CalendarClockIcon } from "lucide-react";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { getSlotStatusBadgeVariant } from "@/components/slot-details";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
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

const sessionConfig = {
	total: { label: "Sessions", color: "var(--chart-1)" },
	attended: { label: "Attended", color: "var(--chart-2)" },
} satisfies ChartConfig;

const statusConfig = {
	count: { label: "Sessions", color: "var(--chart-3)" },
} satisfies ChartConfig;

function SessionsOverTime({ days }: { days: number }) {
	const { data, isPending } = useQuery(
		api.dashboard.sessions.queryOptions({ input: { days } }),
	);
	const daily = data?.daily ?? [];
	const byStatus = (data?.byStatus ?? []).map((row) => ({
		status: snakeToTitleCase(row.status) ?? row.status,
		count: row.count,
	}));

	return (
		<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
			<Card>
				<CardHeader>
					<CardTitle>Sessions per day</CardTitle>
					<CardDescription>
						Scheduled and attended, last {days} days
					</CardDescription>
				</CardHeader>
				<CardContent>
					{isPending && <Skeleton className="h-64 w-full" />}
					{!isPending && daily.length === 0 && (
						<Empty>
							<EmptyTitle>No sessions</EmptyTitle>
							<EmptyDescription>
								No sessions in this date range.
							</EmptyDescription>
						</Empty>
					)}
					{daily.length > 0 && (
						<ChartContainer config={sessionConfig} className="h-64 w-full">
							<BarChart data={daily}>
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
								<Bar dataKey="total" fill="var(--color-total)" radius={4} />
								<Bar
									dataKey="attended"
									fill="var(--color-attended)"
									radius={4}
								/>
							</BarChart>
						</ChartContainer>
					)}
				</CardContent>
			</Card>
			<Card>
				<CardHeader>
					<CardTitle>Sessions by status</CardTitle>
					<CardDescription>Last {days} days</CardDescription>
				</CardHeader>
				<CardContent>
					{isPending && <Skeleton className="h-64 w-full" />}
					{byStatus.length > 0 && (
						<ChartContainer config={statusConfig} className="h-64 w-full">
							<BarChart data={byStatus}>
								<CartesianGrid vertical={false} />
								<XAxis dataKey="status" tickLine={false} axisLine={false} />
								<YAxis
									allowDecimals={false}
									tickLine={false}
									axisLine={false}
									width={32}
								/>
								<ChartTooltip content={<ChartTooltipContent />} />
								<Bar dataKey="count" fill="var(--color-count)" radius={4} />
							</BarChart>
						</ChartContainer>
					)}
				</CardContent>
			</Card>
		</div>
	);
}

function UpcomingSessions() {
	const { data = [], isPending } = useQuery(
		api.dashboard.upcoming.queryOptions(),
	);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Upcoming sessions</CardTitle>
				<CardDescription>The next sessions on the calendar</CardDescription>
				<CardAction>
					<Button asChild variant="outline" size="sm">
						<Link href="/calender">Calendar</Link>
					</Button>
				</CardAction>
			</CardHeader>
			<CardContent>
				{isPending && <Skeleton className="h-40 w-full" />}
				{!isPending && data.length === 0 && (
					<Empty>
						<EmptyTitle>No upcoming sessions</EmptyTitle>
						<EmptyDescription>Nothing is scheduled.</EmptyDescription>
					</Empty>
				)}
				<ItemGroup>
					{data.map((slot) => (
						<Item key={slot.id} variant="outline" size="sm">
							<ItemMedia variant="icon">
								<CalendarClockIcon />
							</ItemMedia>
							<ItemContent>
								<ItemTitle>
									{slot.lesson?.name ?? "Session"}
									{slot.student?.user?.name && ` · ${slot.student.user.name}`}
								</ItemTitle>
								<ItemDescription>
									{format(new Date(slot.startTime), "EEE, MMM d · p")}
									{slot.teacher?.user?.name && ` · ${slot.teacher.user.name}`}
								</ItemDescription>
							</ItemContent>
							<ItemActions>
								<Badge variant={getSlotStatusBadgeVariant(slot.status)}>
									{snakeToTitleCase(slot.status)}
								</Badge>
								<Button asChild variant="ghost" size="sm">
									<Link href={`/slots/${slot.id}` as "/"}>
										Details
										<ArrowRightIcon />
									</Link>
								</Button>
							</ItemActions>
						</Item>
					))}
				</ItemGroup>
			</CardContent>
		</Card>
	);
}

function TeacherWorkload({ days }: { days: number }) {
	const { data = [], isPending } = useQuery(
		api.dashboard.teachers.queryOptions({ input: { days } }),
	);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Teacher workload</CardTitle>
				<CardDescription>
					Top 10 teachers by sessions, last {days} days
				</CardDescription>
			</CardHeader>
			<CardContent>
				{isPending && <Skeleton className="h-40 w-full" />}
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Teacher</TableHead>
							<TableHead>Sessions</TableHead>
							<TableHead>Attended</TableHead>
							<TableHead>Rescheduled</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{data.map((teacher) => (
							<TableRow key={teacher.id}>
								<TableCell>
									<Button variant="link" asChild className="h-auto p-0">
										<Link href={`/teachers/${teacher.id}` as "/"}>
											<Avatar size="sm">
												<AvatarImage
													src={teacher.image ?? undefined}
													alt={teacher.name}
												/>
												<AvatarFallback>{teacher.name[0]}</AvatarFallback>
											</Avatar>
											{teacher.name}
										</Link>
									</Button>
								</TableCell>
								<TableCell>{teacher.sessions}</TableCell>
								<TableCell>{teacher.attended}</TableCell>
								<TableCell>{teacher.rescheduled}</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</CardContent>
		</Card>
	);
}

export function DashboardSessions({
	days,
	role,
}: {
	days: number;
	role: "admin" | "scheduler" | "teacher" | "financier";
}) {
	return (
		<div className="flex flex-col gap-4">
			<SessionsOverTime days={days} />
			<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
				<UpcomingSessions />
				{role !== "teacher" && <TeacherWorkload days={days} />}
			</div>
		</div>
	);
}
