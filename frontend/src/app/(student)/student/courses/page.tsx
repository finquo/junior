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

export default function Page() {
	const [courseId, setCourseId] = useQueryState("courseId");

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
					<div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:w-5xl xl:w-7xl">
						<div className="col-span-1 space-y-4">
							<Select value={selectedId} onValueChange={setCourseId}>
								<SelectTrigger className="w-full justify-start">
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
							<LoadQuery
								label="Course Details"
								api={api.student.getCourseMeta.queryOptions({
									input: { courseId: selectedId },
								})}
							>
								{(course) => <Details course={course} />}
							</LoadQuery>
							<LoadQuery
								label="Course Summary"
								api={api.student.getCourseVideoGroups.queryOptions({
									input: { courseId: selectedId },
								})}
								wrapper={(children) => (
									<Card>
										<CardHeader>
											<CardTitle>Course Summary</CardTitle>
											<CardDescription>
												Modules and videos in the order you can watch
											</CardDescription>
										</CardHeader>
										<CardContent>{children}</CardContent>
									</Card>
								)}
							>
								{(modules) => <SummaryView modules={modules} />}
							</LoadQuery>
						</div>
						<div className="col-span-2">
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
										<CardContent>{children}</CardContent>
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
