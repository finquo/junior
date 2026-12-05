"use client";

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
import { GraduationCapIcon, SparklesIcon } from "lucide-react";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { LoadQuery } from "../_components/load-query";
import { NextClass } from "../_components/next-class";
import { StudentErrorCard } from "../_components/state-card";
import { ContinueLearningCard } from "./_components/continue-learning-card";
import { StudentStatsCard } from "./_components/student-stats-card";
import { TodayGoalCard } from "./_components/today-goal-card";

type Course = API_Returns["student"]["getCourses"][number];

function WelcomeCard() {
	return (
		<Card>
			<CardHeader>
				<CardTitle>Welcome to Finquo Junior</CardTitle>
				<CardDescription>
					Your learning space is ready. Your program and courses will appear
					here as soon as they are assigned.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<ItemGroup>
					<Item className="bg-secondary-background">
						<ItemMedia variant="icon">
							<GraduationCapIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>Your program</ItemTitle>
							<ItemDescription>
								Once a program is assigned, your sessions and lessons will show
								up here.
							</ItemDescription>
						</ItemContent>
					</Item>
					<Item className="bg-secondary-background">
						<ItemMedia variant="icon">
							<SparklesIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>Your courses</ItemTitle>
							<ItemDescription>
								Assigned courses will appear here with everything you need to
								start learning.
							</ItemDescription>
						</ItemContent>
					</Item>
				</ItemGroup>
			</CardContent>
		</Card>
	);
}

function UpcomingClass() {
	return (
		<LoadQuery
			label="Classes"
			api={api.student.getSlots.queryOptions()}
			empty={() => <NextClass slot={undefined} />}
			error={() => (
				<StudentErrorCard
					title="We couldn't load your classes"
					description="Please try again in a moment."
				/>
			)}
		>
			{(slots) => {
				const now = Date.now();
				const next = slots
					.filter((slot) => new Date(slot.expectedEndTime).getTime() >= now)
					.sort(
						(a, b) =>
							new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
					)[0];

				return <NextClass slot={next} />;
			}}
		</LoadQuery>
	);
}

function HomeView({ courses }: { courses: Course[] }) {
	return (
		<div className="flex flex-col gap-4">
			<StudentStatsCard />
			<div className="grid items-start gap-4 lg:grid-cols-2">
				<UpcomingClass />
				<ContinueLearningCard courses={courses} />
				<TodayGoalCard courses={courses} />
			</div>
		</div>
	);
}

export default function Page() {
	return (
		<LoadQuery
			label="Courses"
			api={api.student.getCourses.queryOptions()}
			empty={() => <WelcomeCard />}
			error={() => (
				<StudentErrorCard
					title="We couldn't load your courses"
					description="Please try again in a moment."
				/>
			)}
		>
			{(courses) => <HomeView courses={courses} />}
		</LoadQuery>
	);
}
