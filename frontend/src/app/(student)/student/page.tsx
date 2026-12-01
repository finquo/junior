"use client";

import { BookOpenIcon, GraduationCapIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { api } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";
import type { API_Returns } from "@/lib/api";
import { StudentErrorCard } from "../_components/state-card";
import SessionsPage from "./sessions/page";

type Course = API_Returns["student"]["getCourses"][number];

function CoursesCard({ courses }: { courses: Course[] }) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>Your Courses</CardTitle>
				<CardDescription>
					Your scheduler has given you access to these courses.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<ItemGroup>
					{courses.map((course) => (
						<Item key={course.courseId} variant="outline">
							<ItemMedia variant="icon">
								<BookOpenIcon />
							</ItemMedia>
							<ItemContent>
								<ItemTitle>{course.name}</ItemTitle>
								{course.description && (
									<ItemDescription>{course.description}</ItemDescription>
								)}
								<ItemDescription>
									{course.moduleCount} modules · {course.videoCount} videos
								</ItemDescription>
							</ItemContent>
							<ItemActions>
								{course.isExpired && (
									<Badge variant="destructive">Expired</Badge>
								)}
								<Button asChild size="sm">
									<Link
										href={`/student/courses?courseId=${course.courseId}` as "/"}
									>
										Open
									</Link>
								</Button>
							</ItemActions>
						</Item>
					))}
				</ItemGroup>
			</CardContent>
		</Card>
	);
}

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
					<Item variant="muted">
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
					<Item variant="muted">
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

function NoProgramHome() {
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
			{(courses) => <CoursesCard courses={courses} />}
		</LoadQuery>
	);
}

export default function Page() {
	return (
		<LoadQuery
			label="Program"
			api={api.student.getProgram.queryOptions()}
			empty={() => <NoProgramHome />}
			error={() => (
				<StudentErrorCard
					title="We couldn't load your program"
					description="Please try again in a moment."
				/>
			)}
		>
			{() => <SessionsPage />}
		</LoadQuery>
	);
}
