"use client";

import { Badge } from "design/ui/badge";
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
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "design/ui/item";
import { BookOpenIcon, GraduationCapIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { LoadQuery } from "../_components/load-query";
import { StudentErrorCard } from "../_components/state-card";
import ProgramPage from "./program/page";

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
						<Item key={course.courseId}>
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
								{course.isExpired && <Badge variant="orange">Expired</Badge>}
								<Button
									variant="teal"
									size="sm"
									nativeButton={false}
									render={
										<Link
											href={
												`/student/courses?courseId=${course.courseId}` as "/"
											}
										/>
									}
								>
									Open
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
			{() => <ProgramPage />}
		</LoadQuery>
	);
}
