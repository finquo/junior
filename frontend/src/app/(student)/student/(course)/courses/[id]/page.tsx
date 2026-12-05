"use client";

import { Button } from "design/ui/button";
import { Card, CardFooter } from "design/ui/card";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api } from "@/hooks/api";
import { LoadQuery } from "../../../../_components/load-query";
import {
	StudentErrorCard,
	StudentStateCard,
} from "../../../../_components/state-card";
import { ContinueLearningCard } from "../../../_components/continue-learning-card";
import { CourseCertificateDialog } from "../_components/certificate-dialog";
import { CourseStepper } from "../../../_components/course-stepper";
import { Details } from "../_components/details";
import { CourseProgress } from "../_components/module-progress";

export default function Page() {
	const id = useParams<{ id: string }>().id;

	return (
		<LoadQuery
			label="Courses"
			api={api.student.getCourses.queryOptions()}
			empty={() => (
				<StudentStateCard
					title="Course not found"
					description="This course is not available."
				/>
			)}
			error={() => (
				<StudentErrorCard
					title="We couldn't load this course"
					description="Please try again in a moment."
				/>
			)}
		>
			{(courses) => {
				const selectedCourse = courses.find((course) => course.courseId === id);
				if (!selectedCourse) {
					return (
						<StudentStateCard
							title="Course not found"
							description="This course is not assigned to your account."
						/>
					);
				}

				return (
					<div className="flex flex-col gap-4">
						<CourseStepper courseId={id} />
						<ContinueLearningCard courses={[selectedCourse]} />
						<LoadQuery
							label="Course details"
							api={api.student.getCourseMeta.queryOptions({
								input: { courseId: id },
							})}
							empty={() => (
								<StudentStateCard
									title="Course not found"
									description="This course is not available."
								/>
							)}
							wrapper={(children) => <Card>{children}</Card>}
						>
							{(course) => (
								<>
									<Details course={course}>
										<LoadQuery
											label="Course progress"
											api={api.student.getCourseVideoGroups.queryOptions({
												input: { courseId: id },
											})}
											empty={() => <CourseProgress modules={[]} />}
										>
											{(modules) => <CourseProgress modules={modules} />}
										</LoadQuery>
									</Details>
									<CardFooter className="justify-between">
										{course?.completed && (
											<CourseCertificateDialog
												label="View Certificates"
												enrollmentId={course.enrollmentId}
											/>
										)}
										<Button
											render={
												<Link href={`/student/courses/${id}/modules` as "/"} />
											}
										>
											Explore modules
										</Button>
									</CardFooter>
								</>
							)}
						</LoadQuery>
					</div>
				);
			}}
		</LoadQuery>
	);
}
