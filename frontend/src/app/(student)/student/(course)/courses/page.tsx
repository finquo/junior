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
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemTitle,
} from "design/ui/item";
import { langFlag, langName } from "language-emoji";
import {
	ArrowUpRightIcon,
	GraduationCapIcon,
	MessageSquarePlusIcon,
	VideoIcon,
} from "lucide-react";
import Link from "next/link";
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
			{(courses) => (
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
					<div className="columns-1 gap-4 space-y-4 *:break-inside-avoid md:columns-2">
						{courses.map((course) => (
							<CourseCard key={course.courseId} course={course} />
						))}
						<MoreCoursesCard />
					</div>
				</div>
			)}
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
				<Button
					render={<Link href={`/student/courses/${course.courseId}`} />}
					nativeButton={false}
				>
					Open course
				</Button>
			</CardFooter>
		</Card>
	);
}

function MoreCoursesCard() {
	return (
		<LoadQuery
			label="More courses"
			api={api.student.getAvailableCourses.queryOptions()}
			pending={null}
			empty={() => null}
			error={() => null}
		>
			{(courses) => (
				<Card>
					<CardHeader>
						<CardTitle>More courses</CardTitle>
						<CardDescription>
							Continue your learning with another course.
						</CardDescription>
					</CardHeader>
					<CardContent>
						<ItemGroup>
							{courses.slice(0, 2).map((course) => (
								<Item
									key={course.id}
									size="sm"
									render={
										<a
											href="https://courses.finquo.ai"
											target="_blank"
											rel="noopener noreferrer"
										/>
									}
								>
									<ItemContent>
										<ItemTitle>{course.name}</ItemTitle>
										{course.description && (
											<ItemDescription className="line-clamp-1">
												{course.description}
											</ItemDescription>
										)}
									</ItemContent>
									<ItemActions>
										<Badge variant="violet">
											{langFlag(course.language) ?? ""}{" "}
											{langName(course.language) ?? ""}
										</Badge>
									</ItemActions>
								</Item>
							))}
						</ItemGroup>
					</CardContent>
					<CardFooter>
						<Button
							render={
								<a
									href="https://courses.finquo.ai"
									target="_blank"
									rel="noopener noreferrer"
								/>
							}
							nativeButton={false}
						>
							Explore courses
							<ArrowUpRightIcon />
						</Button>
					</CardFooter>
				</Card>
			)}
		</LoadQuery>
	);
}
