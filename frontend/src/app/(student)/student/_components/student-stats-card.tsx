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
	const videoLabel = videoClicks === 1 ? "video" : "videos";
	const quizLabel = quizSubmits === 1 ? "quiz" : "quizzes";
	const streakTitle = streak === 0 ? "No streak yet" : `${streak} day streak`;
	const streakDescription =
		streak === 0
			? "Start with one video or quiz."
			: "Learn today to keep it going.";

	const pointsItem = (
		<Item orientation="vertical" variant="neutral">
			<ItemMedia variant="icon">
				<TrophyIcon />
			</ItemMedia>
			<ItemContent>
				<ItemTitle>{points.toLocaleString()} points</ItemTitle>
				<ItemDescription>From videos and quizzes.</ItemDescription>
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
				<ItemTitle>{formatWatchTime(watchSeconds)} today</ItemTitle>
				<ItemDescription>
					{videoClicks} {videoLabel} · {quizSubmits} {quizLabel}
				</ItemDescription>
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
					Every video, quiz and try adds to your streak.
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
