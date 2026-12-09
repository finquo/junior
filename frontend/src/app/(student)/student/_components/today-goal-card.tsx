"use client";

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
import { LoadQuery } from "../../_components/load-query";

type Goal = {
	watchedVideo: boolean;
	hasQuiz: boolean;
	quizDone: boolean;
};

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

function TodayGoal({ goal, compact }: { goal: Goal; compact: boolean }) {
	const videoGoalText = goal.watchedVideo
		? "Done — you've watched a video."
		: "Play a video in any of your courses.";
	const quizGoalText = goal.quizDone
		? "Done — your quiz answers are submitted."
		: "Answer one quiz from your course.";

	const goals = (
		<ItemGroup>
			<Item>
				<ItemMedia>
					<GoalCheck
						done={goal.watchedVideo}
						label="Watch at least one video"
					/>
				</ItemMedia>
				<ItemContent>
					<ItemTitle>Watch at least one video</ItemTitle>
					<ItemDescription>{videoGoalText}</ItemDescription>
				</ItemContent>
			</Item>
			{goal.hasQuiz && (
				<Item>
					<ItemMedia>
						<GoalCheck done={goal.quizDone} label="Do one quiz" />
					</ItemMedia>
					<ItemContent>
						<ItemTitle>Do one quiz</ItemTitle>
						<ItemDescription>{quizGoalText}</ItemDescription>
					</ItemContent>
				</Item>
			)}
		</ItemGroup>
	);

	if (compact) {
		return (
			<Item orientation="vertical" variant="neutral">
				<ItemContent>
					<ItemTitle>Today&apos;s goal</ItemTitle>
					<ItemDescription>
						A couple of small wins to keep your learning going.
					</ItemDescription>
				</ItemContent>
				{goals}
			</Item>
		);
	}

	return (
		<Card>
			<CardHeader>
				<CardTitle>Today&apos;s goal</CardTitle>
				<CardDescription>
					A couple of small wins to keep your learning going.
				</CardDescription>
			</CardHeader>
			<CardContent>{goals}</CardContent>
		</Card>
	);
}

export function TodayGoalCard({ compact = false }: { compact?: boolean }) {
	const className = compact ? "h-40 w-64" : "h-56 w-full";

	return (
		<LoadQuery
			skeleton={{ className }}
			label="Today's goal"
			api={api.student.getTodayGoal.queryOptions()}
		>
			{(goal) => <TodayGoal goal={goal} compact={compact} />}
		</LoadQuery>
	);
}
