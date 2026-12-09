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
import { CourseRoadmap } from "../../../_components/course-roadmap";
import { CourseCertificateDialog } from "../_components/certificate-dialog";
import { CourseQuizItem } from "../_components/course-quiz-item";
import { Details } from "../_components/details";
import { CourseProgress } from "../_components/module-progress";

export default function Page() {
	const id = useParams<{ id: string }>().id;

	return (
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
			error={() => (
				<StudentErrorCard
					title="We couldn't load this course"
					description="Please try again in a moment."
				/>
			)}
			wrapper={(c) => (
				<div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
					{c}
				</div>
			)}
		>
			{(course) => (
				<>
					<ContinueLearningCard
						courses={[{ courseId: course.id, name: course.name }]}
					/>
					<Card>
						<Details course={course}>
							<LoadQuery
								label="Course progress"
								skeleton={{ className: "h-16 w-full" }}
								api={api.student.getCourseVideoGroups.queryOptions({
									input: { courseId: id },
								})}
								empty={() => <CourseProgress modules={[]} />}
							>
								{(modules) => <CourseProgress modules={modules} />}
							</LoadQuery>
							{course.quiz.length > 0 && (
								<LoadQuery
									label="Course quiz"
									skeleton={{ className: "h-16 w-full" }}
									api={api.student.getCourseVideoGroups.queryOptions({
										input: { courseId: id },
									})}
									wrapper={(c) => (
										<div className="[&>:nth-child(1)]:w-full">{c}</div>
									)}
								>
									{(modules) => {
										const allDone = modules.every(
											(module) => module.status === "attended",
										);
										if (!allDone) return null;

										return (
											<CourseQuizItem
												courseId={course.id}
												quiz={course.quiz}
												canAttempt
											/>
										);
									}}
								</LoadQuery>
							)}
						</Details>
						<CardFooter className="!flex-wrap justify-between">
							{course.completed && (
								<CourseCertificateDialog
									label="View Certificates"
									enrollmentId={course.enrollmentId}
								/>
							)}
							<Button
								nativeButton={false}
								render={<Link href={`/student/courses/${id}/modules`} />}
							>
								Explore modules
							</Button>
						</CardFooter>
					</Card>
					<CourseRoadmap input={{ courseId: id }} />
				</>
			)}
		</LoadQuery>
	);
}
