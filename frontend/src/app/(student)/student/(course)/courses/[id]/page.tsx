"use client";

import { useParams } from "next/navigation";
import { api } from "@/hooks/api";
import { useAuth } from "@/hooks/auth";
import { LoadQuery } from "../../../../_components/load-query";
import {
	StudentErrorCard,
	StudentStateCard,
} from "../../../../_components/state-card";
import { PopCertificateCard } from "../../_components/pop/pop-certificate-card";
import { PopCourseHero } from "../../_components/pop/pop-course-hero";
import { PopJourney } from "../../_components/pop/pop-journey";
import { countDone } from "../../_components/pop/pop-state";
import { CourseQuizItem } from "../_components/course-quiz-item";

/** Pop theme course home: hero, zig-zag path, final quiz, certificate. */
export default function Page() {
	const id = useParams<{ id: string }>().id;
	const { data: user } = useAuth();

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
		>
			{(course) => (
				<LoadQuery
					label="Course modules"
					skeleton={{ className: "h-96 w-full" }}
					api={api.student.getCourseVideoGroups.queryOptions({
						input: { courseId: id },
					})}
					empty={() => (
						<StudentStateCard
							title="Modules coming soon"
							description="Your teacher is still adding this course's videos."
						/>
					)}
					wrapper={(c) => <div className="flex flex-col gap-4">{c}</div>}
				>
					{(modules) => {
						const modulesLeft = modules.length - countDone(modules);
						const showFinalQuiz = course.quiz.length > 0 && modulesLeft === 0;

						return (
							<>
								<PopCourseHero
									courseName={course.name}
									studentName={user?.name ?? ""}
									modules={modules}
								/>
								<PopJourney
									modules={modules}
									completed={course.completed}
									courseId={course.id}
									quiz={course.quiz}
								/>
								{showFinalQuiz && (
									<CourseQuizItem
										courseId={course.id}
										quiz={course.quiz}
										canAttempt
									/>
								)}
								<PopCertificateCard
									courseName={course.name}
									studentName={user?.name ?? ""}
									enrollmentId={course.enrollmentId}
									completed={course.completed}
									modulesLeft={modulesLeft}
								/>
							</>
						);
					}}
				</LoadQuery>
			)}
		</LoadQuery>
	);
}
