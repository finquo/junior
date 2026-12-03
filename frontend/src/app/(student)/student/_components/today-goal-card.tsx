"use client";

import { useQueries } from "@tanstack/react-query";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import {
	Item,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "design/ui/item";
import { CheckIcon } from "lucide-react";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";

type Course = API_Returns["student"]["getCourses"][number];

function GoalCheck({ done, label }: { done: boolean; label: string }) {
	return (
		<Button
			aria-label={label}
			size="icon"
			variant={done ? "reverse" : "neutral"}
		>
			<CheckIcon aria-hidden className={done ? undefined : "opacity-30"} />
		</Button>
	);
}

export function TodayGoalCard({ courses }: { courses: Course[] }) {
	const groupQueries = useQueries({
		queries: courses.map((course) =>
			api.student.getCourseVideoGroups.queryOptions({
				input: { courseId: course.courseId },
			}),
		),
	});

	const modules = groupQueries.flatMap((query) => query.data ?? []);
	const quizModules = modules.filter((module) => module.quiz.length > 0);

	const answerQueries = useQueries({
		queries: quizModules.map((module) =>
			api.core.module.quizAnswers.queryOptions({
				input: { moduleId: module.id },
			}),
		),
	});

	const watchedVideo = modules.some((module) =>
		module.videos.some((video) => video.progress > 0),
	);
	const quizDone = answerQueries.some((query) => (query.data?.length ?? 0) > 0);

	const videoGoalText = watchedVideo
		? "Done — you've watched a video."
		: "Play a video in any of your courses.";
	const quizGoalText = quizDone
		? "Done — your quiz answers are submitted."
		: "Answer one quiz from your course.";

	return (
		<Card>
			<CardHeader>
				<CardTitle>Today&apos;s goal</CardTitle>
				<CardDescription>
					A couple of small wins to keep your learning going.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<ItemGroup>
					<Item>
						<ItemMedia>
							<GoalCheck done={watchedVideo} label="Watch at least one video" />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>Watch at least one video</ItemTitle>
							<ItemDescription>{videoGoalText}</ItemDescription>
						</ItemContent>
					</Item>
					{quizModules.length > 0 && (
						<Item>
							<ItemMedia>
								<GoalCheck done={quizDone} label="Do one quiz" />
							</ItemMedia>
							<ItemContent>
								<ItemTitle>Do one quiz</ItemTitle>
								<ItemDescription>{quizGoalText}</ItemDescription>
							</ItemContent>
						</Item>
					)}
				</ItemGroup>
			</CardContent>
		</Card>
	);
}
