"use client";

import {
	Bar,
	BarChart,
	CartesianGrid,
	Line,
	LineChart,
	XAxis,
	YAxis,
} from "recharts";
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
import { Empty, EmptyDescription, EmptyTitle } from "@/components/ui/empty";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import type { API_Returns } from "@/lib/api";
import { formatVideoDuration, snakeToTitleCase } from "@/lib/utils";

type CourseAnalyticsData = API_Returns["core"]["course"]["analytics"];

const moduleFunnelConfig = {
	completed: { label: "Students completed", color: "var(--chart-1)" },
} satisfies ChartConfig;

const watchConfig = {
	count: { label: "Video watches", color: "var(--chart-2)" },
} satisfies ChartConfig;

const quizConfig = {
	course: { label: "Course quiz", color: "var(--chart-1)" },
	module: { label: "Module quizzes", color: "var(--chart-3)" },
} satisfies ChartConfig;

const quizStatuses = [
	"correct",
	"wrong",
	"partially_correct",
	"retake",
	"pending",
	"answered",
] as const;

export function CourseLearningAnalytics({
	data,
}: {
	data: CourseAnalyticsData;
}) {
	const courseAnswerMap = new Map(
		data.quiz.courseAnswers.map((row) => [row.status, row.count]),
	);
	const moduleAnswerMap = new Map(
		data.quiz.moduleAnswers.map((row) => [row.status, row.count]),
	);
	const quizStatusData = quizStatuses
		.map((status) => ({
			status: snakeToTitleCase(status) ?? status,
			course: courseAnswerMap.get(status) ?? 0,
			module: moduleAnswerMap.get(status) ?? 0,
		}))
		.filter((row) => row.course > 0 || row.module > 0);

	return (
		<div className="flex flex-col gap-4">
			<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Module completion funnel</CardTitle>
						<CardDescription>
							Students who completed each module in curriculum order
						</CardDescription>
					</CardHeader>
					<CardContent>
						{data.moduleFunnel.length === 0 && (
							<Empty>
								<EmptyTitle>No modules yet</EmptyTitle>
								<EmptyDescription>
									Add modules to track completion drop-off.
								</EmptyDescription>
							</Empty>
						)}
						{data.moduleFunnel.length > 0 && (
							<ChartContainer
								config={moduleFunnelConfig}
								className="h-64 w-full"
							>
								<BarChart data={data.moduleFunnel} layout="vertical">
									<CartesianGrid horizontal={false} />
									<YAxis
										dataKey="name"
										type="category"
										tickLine={false}
										axisLine={false}
										width={120}
									/>
									<XAxis
										type="number"
										allowDecimals={false}
										tickLine={false}
										axisLine={false}
									/>
									<ChartTooltip content={<ChartTooltipContent />} />
									<Bar
										dataKey="completed"
										fill="var(--color-completed)"
										radius={3}
									/>
								</BarChart>
							</ChartContainer>
						)}
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Daily video watches</CardTitle>
						<CardDescription>
							Students watching course videos by date
						</CardDescription>
					</CardHeader>
					<CardContent>
						{data.dailyWatches.length === 0 && (
							<Empty>
								<EmptyTitle>No watch activity yet</EmptyTitle>
								<EmptyDescription>
									Watch activity will appear once students start videos.
								</EmptyDescription>
							</Empty>
						)}
						{data.dailyWatches.length > 0 && (
							<ChartContainer config={watchConfig} className="h-64 w-full">
								<LineChart data={data.dailyWatches}>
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
										dataKey="count"
										stroke="var(--color-count)"
										strokeWidth={2}
										dot
									/>
								</LineChart>
							</ChartContainer>
						)}
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Video engagement</CardTitle>
					<CardDescription>
						Watchers, 100% completions, and average progress per video
					</CardDescription>
				</CardHeader>
				<CardContent>
					{data.videos.length === 0 && (
						<Empty>
							<EmptyTitle>No videos yet</EmptyTitle>
							<EmptyDescription>
								Add videos to track engagement across lessons.
							</EmptyDescription>
						</Empty>
					)}
					{data.videos.length > 0 && (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>#</TableHead>
									<TableHead>Video</TableHead>
									<TableHead>Module</TableHead>
									<TableHead>Duration</TableHead>
									<TableHead>Watchers</TableHead>
									<TableHead>Completed</TableHead>
									<TableHead>Avg Progress</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{data.videos.map((video) => (
									<TableRow key={video.id}>
										<TableCell>{video.position}</TableCell>
										<TableCell>{video.name}</TableCell>
										<TableCell>{video.moduleName}</TableCell>
										<TableCell>{formatVideoDuration(video.duration)}</TableCell>
										<TableCell>{video.watchers}</TableCell>
										<TableCell>{video.completedCount}</TableCell>
										<TableCell>{`${video.avgProgress}%`}</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>

			<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Quiz answer statuses</CardTitle>
						<CardDescription>
							Course quiz ({data.quiz.courseQuestions} questions) and module
							quiz submissions by status
						</CardDescription>
					</CardHeader>
					<CardContent>
						{quizStatusData.length === 0 && (
							<Empty>
								<EmptyTitle>No quiz submissions yet</EmptyTitle>
								<EmptyDescription>
									Answer statuses will appear once students submit quizzes.
								</EmptyDescription>
							</Empty>
						)}
						{quizStatusData.length > 0 && (
							<ChartContainer config={quizConfig} className="h-64 w-full">
								<BarChart data={quizStatusData}>
									<CartesianGrid vertical={false} />
									<XAxis dataKey="status" tickLine={false} axisLine={false} />
									<YAxis
										allowDecimals={false}
										tickLine={false}
										axisLine={false}
										width={32}
									/>
									<ChartTooltip content={<ChartTooltipContent />} />
									<ChartLegend content={<ChartLegendContent />} />
									<Bar dataKey="course" fill="var(--color-course)" radius={3} />
									<Bar dataKey="module" fill="var(--color-module)" radius={3} />
								</BarChart>
							</ChartContainer>
						)}
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Module quiz breakdown</CardTitle>
						<CardDescription>
							Submissions and grading queue per module
						</CardDescription>
					</CardHeader>
					<CardContent>
						{data.quiz.moduleQuizzes.length === 0 && (
							<Empty>
								<EmptyTitle>No module quizzes</EmptyTitle>
								<EmptyDescription>
									Modules with quiz questions will appear here.
								</EmptyDescription>
							</Empty>
						)}
						{data.quiz.moduleQuizzes.length > 0 && (
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Module</TableHead>
										<TableHead>Questions</TableHead>
										<TableHead>Correct</TableHead>
										<TableHead>Wrong</TableHead>
										<TableHead>Retake</TableHead>
										<TableHead>Needs Review</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{data.quiz.moduleQuizzes.map((mod) => (
										<TableRow key={mod.id}>
											<TableCell>{mod.name}</TableCell>
											<TableCell>{mod.questions}</TableCell>
											<TableCell>{mod.correct}</TableCell>
											<TableCell>{mod.wrong}</TableCell>
											<TableCell>{mod.retake}</TableCell>
											<TableCell>{mod.pending}</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						)}
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
