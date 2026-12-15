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
	Item,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "design/ui/item";
import type { LucideIcon } from "lucide-react";
import {
	CalendarCheckIcon,
	ClockIcon,
	CrownIcon,
	FlameIcon,
	GraduationCapIcon,
	ListChecksIcon,
	MedalIcon,
	StarIcon,
	VideoIcon,
	ZapIcon,
} from "lucide-react";
import { api } from "@/hooks/api";

type Facts = {
	points: number;
	streak: number;
	watchSeconds: number;
	activeDays: number;
	quizSubmits: number;
	classesAttended: number;
};

type BadgeDefinition = {
	id: string;
	label: string;
	requirement: string;
	icon: LucideIcon;
	variant: "amber" | "violet" | "orange" | "teal" | "main";
	scope?: "course" | "program";
	earned: (facts: Facts) => boolean;
};

const badges: BadgeDefinition[] = [
	{
		id: "first-points",
		label: "First points",
		requirement: "Earn your first point",
		icon: StarIcon,
		variant: "amber",
		earned: ({ points }) => points > 0,
	},
	{
		id: "streak-3",
		label: "3 day streak",
		requirement: "Learn 3 days in a row",
		icon: FlameIcon,
		variant: "orange",
		earned: ({ streak }) => streak >= 3,
	},
	{
		id: "streak-7",
		label: "7 day streak",
		requirement: "Learn 7 days in a row",
		icon: ZapIcon,
		variant: "violet",
		earned: ({ streak }) => streak >= 7,
	},
	{
		id: "points-100",
		label: "100 points",
		requirement: "Reach 100 points",
		icon: MedalIcon,
		variant: "teal",
		earned: ({ points }) => points >= 100,
	},
	{
		id: "points-500",
		label: "500 points",
		requirement: "Reach 500 points",
		icon: CrownIcon,
		variant: "main",
		earned: ({ points }) => points >= 500,
	},
	{
		id: "active-7",
		label: "7 active days",
		requirement: "Be active on 7 days",
		icon: CalendarCheckIcon,
		variant: "amber",
		earned: ({ activeDays }) => activeDays >= 7,
	},
	{
		id: "watched-10h",
		label: "10 hours watched",
		requirement: "Watch 10 hours of video",
		icon: ClockIcon,
		variant: "violet",
		scope: "course",
		earned: ({ watchSeconds }) => watchSeconds >= 10 * 60 * 60,
	},
	{
		id: "first-class",
		label: "First class",
		requirement: "Attend your first live class",
		icon: VideoIcon,
		variant: "teal",
		scope: "program",
		earned: ({ classesAttended }) => classesAttended >= 1,
	},
	{
		id: "classes-5",
		label: "5 classes",
		requirement: "Attend 5 live classes",
		icon: GraduationCapIcon,
		variant: "amber",
		scope: "program",
		earned: ({ classesAttended }) => classesAttended >= 5,
	},
	{
		id: "classes-10",
		label: "10 classes",
		requirement: "Attend 10 live classes",
		icon: CrownIcon,
		variant: "violet",
		scope: "program",
		earned: ({ classesAttended }) => classesAttended >= 10,
	},
	{
		id: "quiz-10",
		label: "10 quizzes",
		requirement: "Submit 10 quizzes",
		icon: ListChecksIcon,
		variant: "orange",
		earned: ({ quizSubmits }) => quizSubmits >= 10,
	},
];

export function BadgesCard() {
	const { data: student } = useQuery(api.student.get.queryOptions());
	const { data: courses = [] } = useQuery(
		api.student.getCourses.queryOptions(),
	);
	const { data: program } = useQuery(api.student.getProgram.queryOptions());
	const { data: activity = [] } = useQuery(
		api.student.getActivity.queryOptions({ input: { days: 365 } }),
	);

	const hasCourses = courses.length > 0;
	const hasProgram = Boolean(program);
	const visibleBadges = badges.filter((badge) => {
		if (badge.scope === "course") return hasCourses;
		if (badge.scope === "program") return hasProgram;
		return true;
	});

	const facts = {
		points: student?.points ?? 0,
		streak: student?.streak ?? 0,
		watchSeconds: activity.reduce((sum, row) => sum + row.watchSeconds, 0),
		activeDays: activity.filter(
			(row) =>
				row.watchSeconds > 0 ||
				row.videoClicks > 0 ||
				row.quizSubmits > 0 ||
				row.pauseTries > 0 ||
				row.classesAttended > 0,
		).length,
		quizSubmits: activity.reduce((sum, row) => sum + row.quizSubmits, 0),
		classesAttended: activity.reduce(
			(sum, row) => sum + row.classesAttended,
			0,
		),
	};

	const earnedCount = visibleBadges.filter((badge) =>
		badge.earned(facts),
	).length;

	return (
		<Card>
			<CardHeader>
				<CardTitle>Badges</CardTitle>
				<CardDescription>
					{earnedCount} of {visibleBadges.length} badges earned from your
					activity.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<ItemGroup className="md:grid md:grid-cols-3">
					{visibleBadges.map((badge) => {
						const earned = badge.earned(facts);
						const Icon = badge.icon;
						return (
							<Item
								key={badge.id}
								variant={earned ? badge.variant : "default"}
								orientation="vertical"
								className={earned ? undefined : "opacity-40"}
							>
								<ItemMedia variant="icon">
									<Icon />
								</ItemMedia>
								<ItemContent>
									<ItemTitle>{badge.label}</ItemTitle>
									<ItemDescription>{badge.requirement}</ItemDescription>
								</ItemContent>
							</Item>
						);
					})}
				</ItemGroup>
			</CardContent>
		</Card>
	);
}
