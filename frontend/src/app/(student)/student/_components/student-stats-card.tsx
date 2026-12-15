"use client";

import { useQuery } from "@tanstack/react-query";
import { getUtcDay } from "backend/config";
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
import { PlayIcon, TrophyIcon, ZapIcon } from "lucide-react";
import { api } from "@/hooks/api";

function formatWatchTime(seconds: number) {
	const minutes = Math.round(seconds / 60);
	return `${minutes} min`;
}

export function StudentStatsCard({ compact = false }: { compact?: boolean }) {
	const { data: student } = useQuery(api.student.get.queryOptions());
	const { data: courses = [] } = useQuery(
		api.student.getCourses.queryOptions(),
	);
	const { data: program } = useQuery(api.student.getProgram.queryOptions());
	const { data: activity = [] } = useQuery(
		api.student.getActivity.queryOptions({ input: { days: 1 } }),
	);

	const today = getUtcDay();
	const todayActivity = activity.find((row) => row.day === today);

	const points = student?.points ?? 0;
	const streak = student?.streak ?? 0;
	const watchSeconds = todayActivity?.watchSeconds ?? 0;
	const videoClicks = todayActivity?.videoClicks ?? 0;
	const quizSubmits = todayActivity?.quizSubmits ?? 0;
	const classesAttended = todayActivity?.classesAttended ?? 0;
	const videoLabel = videoClicks === 1 ? "video" : "videos";
	const quizLabel = quizSubmits === 1 ? "quiz" : "quizzes";
	const classLabel = classesAttended === 1 ? "class" : "classes";
	const programOnly = courses.length === 0 && Boolean(program);
	const streakTitle = streak === 0 ? "No streak yet" : `${streak} day streak`;
	const streakDescription =
		streak === 0
			? "Start with a class, video, or quiz."
			: "Learn today to keep it going.";
	const thirdTitle = programOnly
		? `${classesAttended} ${classLabel} today`
		: `${formatWatchTime(watchSeconds)} today`;
	const thirdDescription = programOnly
		? `${quizSubmits} ${quizLabel}`
		: classesAttended > 0
			? `${videoClicks} ${videoLabel} · ${classesAttended} ${classLabel} · ${quizSubmits} ${quizLabel}`
			: `${videoClicks} ${videoLabel} · ${quizSubmits} ${quizLabel}`;

	const pointsItem = (
		<Item orientation="vertical" variant="neutral">
			<ItemMedia variant="icon">
				<TrophyIcon />
			</ItemMedia>
			<ItemContent>
				<ItemTitle>{points.toLocaleString()} points</ItemTitle>
				<ItemDescription>From classes, videos, and quizzes.</ItemDescription>
			</ItemContent>
		</Item>
	);
	const streakItem = (
		<Item orientation="vertical" variant="neutral">
			<ItemMedia variant="icon">
				<ZapIcon />
			</ItemMedia>
			<ItemContent>
				<ItemTitle>{streakTitle}</ItemTitle>
				<ItemDescription>{streakDescription}</ItemDescription>
			</ItemContent>
		</Item>
	);
	const watchTimeItem = (
		<Item orientation="vertical" variant="neutral">
			<ItemMedia variant="icon">
				<PlayIcon />
			</ItemMedia>
			<ItemContent>
				<ItemTitle>{thirdTitle}</ItemTitle>
				<ItemDescription>{thirdDescription}</ItemDescription>
			</ItemContent>
		</Item>
	);

	if (compact) {
		return (
			<ItemGroup className="grid grid-cols-1 md:grid-cols-2">
				{pointsItem}
				{streakItem}
			</ItemGroup>
		);
	}

	return (
		<Card variant="main">
			<CardHeader>
				<CardTitle>Your progress</CardTitle>
				<CardDescription>
					Every class, video, and quiz adds to your streak.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<ItemGroup className="md:grid md:grid-cols-3">
					{pointsItem}
					{streakItem}
					{watchTimeItem}
				</ItemGroup>
			</CardContent>
		</Card>
	);
}
