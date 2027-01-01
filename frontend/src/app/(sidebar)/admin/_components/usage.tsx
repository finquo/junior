"use client";

import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { formatLocaleLabel } from "utils";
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
import { api } from "@/hooks/api";

const courseConfig = {
	students: { label: "Enrolled", color: "var(--chart-1)" },
	active: { label: "Active", color: "var(--chart-2)" },
} satisfies ChartConfig;

const programConfig = {
	students: { label: "Students", color: "var(--chart-3)" },
} satisfies ChartConfig;

export function UsersPerCourse() {
	const { data: courses = [], isPending } = useQuery(
		api.dashboard.usersPerCourse.queryOptions(),
	);
	const data = courses.map((course) => ({
		...course,
		label: `${course.name} · ${formatLocaleLabel(course.language)}`,
	}));

	return (
		<Card>
			<CardHeader>
				<CardTitle>Users per course</CardTitle>
				<CardDescription>Enrolled and still-active students</CardDescription>
			</CardHeader>
			<CardContent>
				{isPending && <Skeleton className="h-64 w-full" />}
				{!isPending && data.length === 0 && (
					<Empty>
						<EmptyTitle>No courses yet</EmptyTitle>
						<EmptyDescription>Courses will appear here.</EmptyDescription>
					</Empty>
				)}
				{data.length > 0 && (
					<ChartContainer
						config={courseConfig}
						className="w-full"
						style={{ height: Math.max(240, data.length * 44) }}
					>
						<BarChart data={data} layout="vertical">
							<CartesianGrid horizontal={false} />
							<YAxis
								dataKey="label"
								type="category"
								tickLine={false}
								axisLine={false}
								width={220}
							/>
							<XAxis type="number" allowDecimals={false} hide />
							<ChartTooltip content={<ChartTooltipContent />} />
							<Bar dataKey="students" fill="var(--color-students)" radius={4} />
							<Bar dataKey="active" fill="var(--color-active)" radius={4} />
						</BarChart>
					</ChartContainer>
				)}
			</CardContent>
		</Card>
	);
}

export function UsersPerProgram() {
	const { data = [], isPending } = useQuery(
		api.dashboard.usersPerProgram.queryOptions(),
	);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Users per program</CardTitle>
				<CardDescription>Students assigned to each program</CardDescription>
			</CardHeader>
			<CardContent>
				{isPending && <Skeleton className="h-64 w-full" />}
				{!isPending && data.length === 0 && (
					<Empty>
						<EmptyTitle>No programs yet</EmptyTitle>
						<EmptyDescription>Programs will appear here.</EmptyDescription>
					</Empty>
				)}
				{data.length > 0 && (
					<ChartContainer
						config={programConfig}
						className="w-full"
						style={{ height: Math.max(240, data.length * 44) }}
					>
						<BarChart data={data} layout="vertical">
							<CartesianGrid horizontal={false} />
							<YAxis
								dataKey="name"
								type="category"
								tickLine={false}
								axisLine={false}
								width={140}
							/>
							<XAxis type="number" allowDecimals={false} hide />
							<ChartTooltip content={<ChartTooltipContent />} />
							<Bar dataKey="students" fill="var(--color-students)" radius={4} />
						</BarChart>
					</ChartContainer>
				)}
			</CardContent>
		</Card>
	);
}
