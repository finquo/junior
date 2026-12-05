"use client";

import { useQueries, useQuery } from "@tanstack/react-query";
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
	correct: {
		label: "Correct",
		color: "var(--chart-5)",
	},
	wrong: {
		label: "Wrong",
		color: "var(--chart-4)",
	},
	pending: {
		label: "Pending",
		color: "var(--chart-2)",
	},
} satisfies ChartConfig;

export function QuizBreakdown() {
	const { data: courses = [] } = useQuery(
		api.student.getCourses.queryOptions(),
	);
	const groupQueries = useQueries({
		queries: courses.map((course) =>
			api.student.getCourseVideoGroups.queryOptions({
				input: { courseId: course.courseId },
			}),
		),
	});

	const quizModules = groupQueries
		.flatMap((query) => query.data ?? [])
		.filter((module) => module.quiz.length > 0);

	const answerQueries = useQueries({
		queries: quizModules.map((module) =>
			api.core.module.quizAnswers.queryOptions({
				input: { moduleId: module.id },
			}),
		),
	});

	const isLoading =
		groupQueries.some((query) => query.isPending) ||
		answerQueries.some((query) => query.isPending);

	if (isLoading) {
		return (
			<Card>
				<CardContent>
					<Loader />
				</CardContent>
			</Card>
		);
	}

	const totalQuestions = quizModules.reduce(
		(sum, module) => sum + module.quiz.length,
		0,
	);
	const answers = answerQueries.flatMap((query) => query.data ?? []);
	const correct = answers.filter((answer) => answer.status === "correct").length;
	const wrong = answers.filter((answer) => answer.status === "wrong").length;
	const pending = Math.max(0, totalQuestions - correct - wrong);

	const data = [
		{ key: "correct", value: correct },
		{ key: "wrong", value: wrong },
		{ key: "pending", value: pending },
	].filter((entry) => entry.value > 0);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Quiz answers</CardTitle>
				<CardDescription>
					How your answers are doing across all quiz questions.
				</CardDescription>
			</CardHeader>
			<CardContent>
				{totalQuestions === 0 ? (
					<Empty>
						<EmptyHeader>
							<EmptyMedia variant="icon">
								<ChartPieIcon />
							</EmptyMedia>
							<EmptyTitle>No quizzes yet</EmptyTitle>
							<EmptyDescription>
								Quizzes from your courses will show up here.
							</EmptyDescription>
						</EmptyHeader>
					</Empty>
				) : (
					<ChartContainer
						config={chartConfig}
						className="mx-auto aspect-square h-64"
					>
						<PieChart>
							<ChartTooltip
								cursor={false}
								content={<ChartTooltipContent nameKey="key" />}
							/>
							<Pie data={data} dataKey="value" nameKey="key" innerRadius={48}>
								{data.map((entry) => (
									<Cell
										key={entry.key}
										fill={`var(--color-${entry.key})`}
									/>
								))}
							</Pie>
							<ChartLegend content={<ChartLegendContent nameKey="key" />} />
						</PieChart>
					</ChartContainer>
				)}
			</CardContent>
		</Card>
	);
}
