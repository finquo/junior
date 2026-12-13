"use client";

import { Badge } from "design/ui/badge";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { langFlag, langName } from "language-emoji";
import {
	GraduationCapIcon,
	MessageSquarePlusIcon,
	VideoIcon,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { BadgeGroup } from "../../../_components/badge-group";
import { FeedbackDialog } from "../../../_components/feedback-dialog";
import { LoadQuery } from "../../../_components/load-query";
import {
	StudentErrorCard,
	StudentStateCard,
} from "../../../_components/state-card";

type Course = API_Returns["student"]["getCourses"][number];

export default function Page() {
	return (
		<LoadQuery
			label="Courses"
			api={api.student.getCourses.queryOptions()}
			empty={() => (
				<StudentStateCard
					title="No courses yet"
					description="Your courses will appear here once your scheduler adds them."
				/>
			)}
			error={() => (
				<StudentErrorCard
					title="We couldn't load your courses"
					description="Please try again in a moment."
				/>
			)}
		>
			{(courses) => {
				// if (courses.length === 1)
				// 	redirect(`/student/courses/${courses[0].courseId}`);

				return (
					<div className="flex flex-col gap-4">
						<div className="flex items-center justify-between gap-2">
							<h1 className="font-heading text-2xl">Your courses</h1>
							<FeedbackDialog type="dashboard">
								<Button size="xs" variant="neutral">
									<MessageSquarePlusIcon />
									Feedback
								</Button>
							</FeedbackDialog>
						</div>
						<div className="grid items-start gap-4 sm:grid-cols-2">
							{courses.map((course) => (
								<CourseCard key={course.courseId} course={course} />
							))}
						</div>
					</div>
				);
			}}
		</LoadQuery>
	);
}

function CourseCard({ course }: { course: Course }) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>{course.name}</CardTitle>
				{course.description && (
					<CardDescription className="line-clamp-3">
						{course.description}
					</CardDescription>
				)}
			</CardHeader>
			<CardContent>
				<BadgeGroup>
					<Badge variant="violet">
						{langFlag(course.language) ?? ""} {langName(course.language) ?? ""}
					</Badge>
					<Badge variant="amber">
						<GraduationCapIcon />
						{course.moduleCount} modules
					</Badge>
					<Badge variant="main">
						<VideoIcon />
						{course.videoCount} videos
					</Badge>
					{course.isExpired && <Badge variant="orange">Expired</Badge>}
				</BadgeGroup>
			</CardContent>
			<CardFooter>
				<Button render={<Link href={`/student/courses/${course.courseId}`} />}>
					Open course
				</Button>
			</CardFooter>
		</Card>
	);
}
