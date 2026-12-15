"use client";

import { useQuery } from "@tanstack/react-query";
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
	ChartLegend,
	ChartLegendContent,
	ChartTooltip,
	ChartTooltipContent,
} from "design/ui/chart";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "design/ui/empty";
import { ChartPieIcon } from "lucide-react";
import { Cell, Pie, PieChart } from "recharts";
import { api } from "@/hooks/api";
import { Loader } from "../../../_components/loader";

const chartConfig = {
	video_watched: {
		label: "Videos watched",
		color: "var(--chart-1)",
	},
	module_unlocked: {
		label: "Modules unlocked",
		color: "var(--chart-2)",
	},
	quiz_correct: {
		label: "Module quizzes",
		color: "var(--chart-3)",
	},
	course_quiz_correct: {
		label: "Course quizzes",
		color: "var(--chart-4)",
	},
	pause_try: {
		label: "Pause & try",
		color: "var(--chart-5)",
	},
	class_attended: {
		label: "Classes attended",
		color: "#16a34a",
	},
	lesson_quiz_correct: {
		label: "Class quizzes",
		color: "#ec4899",
	},
	program_completed: {
		label: "Program completed",
		color: "#ef4444",
	},
} satisfies ChartConfig;

export function PointsBreakdown() {
	const { data: rows = [], isPending } = useQuery(
		api.student.getPointsBreakdown.queryOptions(),
	);

	if (isPending) {
		return (
			<Card>
				<CardContent>
					<Loader />
				</CardContent>
			</Card>
		);
	}

	const data = rows
		.filter((row) => row.points > 0 && row.type in chartConfig)
		.map((row) => ({ key: row.type, value: row.points }));

	return (
		<Card>
			<CardHeader>
				<CardTitle>Points by activity</CardTitle>
				<CardDescription>
					Where your points come from across learning activities.
				</CardDescription>
			</CardHeader>
			{data.length === 0 ? (
				<CardContent>
					<Empty>
						<EmptyHeader>
							<EmptyMedia variant="icon">
								<ChartPieIcon />
							</EmptyMedia>
							<EmptyTitle>No points yet</EmptyTitle>
							<EmptyDescription>
								Points from your activities will show up here.
							</EmptyDescription>
						</EmptyHeader>
					</Empty>
				</CardContent>
			) : (
				<ChartContainer
					config={chartConfig}
					className="mx-auto h-64 max-w-full"
				>
					<PieChart>
						<ChartTooltip
							cursor={false}
							content={<ChartTooltipContent nameKey="key" />}
						/>
						<Pie data={data} dataKey="value" nameKey="key" innerRadius={48}>
							{data.map((entry) => (
								<Cell key={entry.key} fill={`var(--color-${entry.key})`} />
							))}
						</Pie>
						<ChartLegend content={<ChartLegendContent nameKey="key" />} />
					</PieChart>
				</ChartContainer>
			)}
		</Card>
	);
}
