"use client";

import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "design/ui/select";
import { LandPlotIcon } from "lucide-react";
import { useQueryState } from "nuqs";
import { api } from "@/hooks/api";
import { LoadQuery } from "../../_components/load-query";
import {
	StudentErrorCard,
	StudentStateCard,
} from "../../_components/state-card";
import { Details } from "./_components/details";
import { CourseProgress, RefreshModules } from "./_components/module-progress";
import { Timeline } from "./_components/timeline";
import { StudentCourseVideoPlayer } from "./_components/video-player";

export default function Page() {
	const [courseId, setCourseId] = useQueryState("courseId");
	const [videoId, setVideoId] = useQueryState("videoId");
	const [, setModuleId] = useQueryState("moduleId");

	const selectCourse = (id: string) => {
		setCourseId(id);
		setVideoId(null);
		setModuleId(null);
	};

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
				const selectedId =
					courses.find((course) => course.courseId === courseId)?.courseId ??
					courses[0]?.courseId;

				if (!selectedId) {
					return (
						<StudentStateCard
							title="No courses yet"
							description="Your courses will appear here once your scheduler adds them."
						/>
					);
				}

				const courseItems = courses.map((course) => ({
					value: course.courseId,
					label: `${course.name}${course.isExpired ? " (Expired)" : ""}`,
				}));

				return (
					<div className="grid items-start gap-4 lg:grid-cols-2">
						<div className="space-y-4">
							<Select
								disabled={courses.length < 2}
								items={courseItems}
								value={selectedId}
								onValueChange={(value) => {
									if (value) selectCourse(value);
								}}
							>
								<SelectTrigger className="justify-start">
									<LandPlotIcon />
									<div className="flex w-full justify-between">
										<SelectValue placeholder="Select a course" />
									</div>
								</SelectTrigger>
								<SelectContent>
									<SelectGroup>
										{courseItems.map((item) => (
											<SelectItem key={item.value} value={item.value}>
												{item.label}
											</SelectItem>
										))}
									</SelectGroup>
								</SelectContent>
							</Select>
							{videoId && (
								<StudentCourseVideoPlayer
									videoId={videoId}
									courseId={selectedId}
								/>
							)}
							<LoadQuery
								label="Course Details"
								api={api.student.getCourseMeta.queryOptions({
									input: { courseId: selectedId },
								})}
								wrapper={(c) => <Card>{c}</Card>}
								empty={() => (
									<StudentStateCard
										title="Course coming soon"
										description="This course is getting ready for you. Check back soon!"
									/>
								)}
							>
								{(course) => (
									<Details course={course}>
										<LoadQuery
											label="Course Progress"
											api={api.student.getCourseVideoGroups.queryOptions({
												input: { courseId: selectedId },
											})}
											empty={() => <CourseProgress modules={[]} />}
										>
											{(modules) => <CourseProgress modules={modules} />}
										</LoadQuery>
									</Details>
								)}
							</LoadQuery>
						</div>
						<div className="space-y-4">
							<LoadQuery
								label="Course Timeline"
								api={api.student.getCourseVideoGroups.queryOptions({
									input: { courseId: selectedId },
								})}
								empty={() => <Timeline courseId={selectedId} modules={[]} />}
								wrapper={(children) => (
									<Card>
										<CardHeader>
											<CardTitle>Course Modules</CardTitle>
											<CardDescription>
												Finish a module to open the next one
											</CardDescription>
											<CardAction>
												<RefreshModules courseId={selectedId} />
											</CardAction>
										</CardHeader>
										<CardContent className="max-h-160 min-h-20 overflow-y-scroll">
											{children}
										</CardContent>
									</Card>
								)}
							>
								{(modules) => (
									<Timeline courseId={selectedId} modules={modules} />
								)}
							</LoadQuery>
						</div>
					</div>
				);
			}}
		</LoadQuery>
	);
}
