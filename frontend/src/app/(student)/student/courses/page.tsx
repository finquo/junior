"use client";

import { LandPlotIcon } from "lucide-react";
import { useQueryState } from "nuqs";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@/components/ui/empty";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { api } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";
import { Details } from "./_components/details";
import { SummaryView } from "./_components/summary";
import { Timeline } from "./_components/timeline";
import { StudentCourseVideoPlayer } from "./_components/video-player";

export default function Page() {
	const [courseId, setCourseId] = useQueryState("courseId");
	const [videoId] = useQueryState("videoId");

	return (
		<LoadQuery label="Courses" api={api.student.getCourses.queryOptions()}>
			{(courses) => {
				const selectedId =
					courses.find((course) => course.courseId === courseId)?.courseId ??
					courses[0]?.courseId;

				if (!selectedId) {
					return (
						<Empty>
							<EmptyHeader>
								<EmptyTitle>No courses assigned</EmptyTitle>
								<EmptyDescription>
									Ask your scheduler to assign a course to your account.
								</EmptyDescription>
							</EmptyHeader>
						</Empty>
					);
				}

				return (
					<div className="grid grid-cols-1 gap-4 md:grid-cols-5 lg:w-5xl xl:w-7xl">
						<div className="col-span-2 space-y-4">
							<Select
								disabled={courses.length < 2}
								value={selectedId}
								onValueChange={setCourseId}
							>
								<SelectTrigger className="!h-10 w-full justify-start border-muted bg-card">
									<LandPlotIcon />
									<div className="flex w-full justify-between">
										<SelectValue placeholder="Select a course" />
									</div>
								</SelectTrigger>
								<SelectContent>
									<SelectGroup>
										{courses.map((course) => (
											<SelectItem key={course.courseId} value={course.courseId}>
												{course.name}
												{course.isExpired ? " (Expired)" : ""}
											</SelectItem>
										))}
									</SelectGroup>
								</SelectContent>
							</Select>
							{videoId && <StudentCourseVideoPlayer videoId={videoId} />}
							<LoadQuery
								label="Course Details"
								api={api.student.getCourseMeta.queryOptions({
									input: { courseId: selectedId },
								})}
								wrapper={(c) => <Card>{c}</Card>}
							>
								{(course) => (
									<Details course={course}>
										<LoadQuery
											label="Course Summary"
											api={api.student.getCourseVideoGroups.queryOptions({
												input: { courseId: selectedId },
											})}
										>
											{(modules) => <SummaryView modules={modules} />}
										</LoadQuery>
									</Details>
								)}
							</LoadQuery>
						</div>
						<div className="col-span-3 space-y-4">
							<LoadQuery
								label="Course Timeline"
								api={api.student.getCourseVideoGroups.queryOptions({
									input: { courseId: selectedId },
								})}
								wrapper={(children) => (
									<Card>
										<CardHeader>
											<CardTitle>Course Modules</CardTitle>
											<CardDescription>
												Modules and videos in the order you can watch
											</CardDescription>
										</CardHeader>
										<CardContent>
											<div className="max-h-160 min-h-20 overflow-y-scroll">
												{children}
											</div>
										</CardContent>
									</Card>
								)}
							>
								{(modules) => <Timeline modules={modules} />}
							</LoadQuery>
						</div>
					</div>
				);
			}}
		</LoadQuery>
	);
}
