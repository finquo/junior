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
import { GraduationCapIcon, VideoIcon } from "lucide-react";
import { useQueryState } from "nuqs";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { BadgeGroup } from "../../_components/badge-group";
import { LoadQuery } from "../../_components/load-query";
import { CourseCertificateDialog } from "./_components/certificate-dialog";

type Course = API_Returns["student"]["getCourses"][number];

function CourseCard({
	course,
	onPick,
}: {
	course: Course;
	onPick: () => void;
}) {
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
						{langFlag(course.language)} {langName(course.language)}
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
				<Button variant={"orange"} onClick={onPick}>
					Choose course
				</Button>
				{course.completed && (
					<CourseCertificateDialog enrollmentId={course.enrollmentId} />
				)}
			</CardFooter>
		</Card>
	);
}

/**
 * Students with more than one course pick one first. Picking sets `?courseId`,
 * which the page reads. With one course the page shows it straight away.
 */
export default function Layout({ children }: { children: React.ReactNode }) {
	const [courseId, setCourseId] = useQueryState("courseId");

	return (
		<LoadQuery
			label="Courses"
			api={api.student.getCourses.queryOptions()}
			empty={() => <>{children}</>}
			error={() => <>{children}</>}
		>
			{(courses) => {
				const picked = courses.some((course) => course.courseId === courseId);
				if (courses.length < 2 || picked) return <>{children}</>;

				return (
					<div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
						<div className="space-y-1">
							<h1 className="font-heading text-2xl">Pick a course</h1>
							<p className="text-sm">Choose what you want to learn today.</p>
						</div>
						<div className="grid gap-4 sm:grid-cols-2">
							{courses.map((course) => (
								<CourseCard
									key={course.courseId}
									course={course}
									onPick={() => setCourseId(course.courseId)}
								/>
							))}
						</div>
					</div>
				);
			}}
		</LoadQuery>
	);
}
