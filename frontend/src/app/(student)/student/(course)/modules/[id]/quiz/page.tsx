"use client";

import { useParams } from "next/navigation";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { LoadQuery } from "../../../../../_components/load-query";
import {
	StudentErrorCard,
	StudentStateCard,
} from "../../../../../_components/state-card";
import { PopQuiz, PopQuizLocked } from "../../../_components/pop/pop-quiz";

type QuizAnswer = API_Returns["core"]["module"]["quizAnswers"][number];
type QuizVideo = API_Returns["student"]["getQuizVideos"][number];

function NotFound() {
	return (
		<StudentStateCard
			title="Quiz not found"
			description="This module does not have a quiz."
		/>
	);
}

/** Pop theme: the module quiz as its own full page (works well on phones). */
export default function Page() {
	const id = useParams<{ id: string }>().id;

	return (
		<LoadQuery
			label="Module quiz"
			api={api.student.getModulePage.queryOptions({
				input: { moduleId: id },
			})}
			empty={() => <NotFound />}
			error={() => (
				<StudentErrorCard
					title="We couldn't load this quiz"
					description="Please try again in a moment."
				/>
			)}
		>
			{(page) => {
				const module = page.modules.find((item) => item.id === id);
				if (!module || module.quiz.length === 0) return <NotFound />;
				if (module.locked || !module.videosCompleted) {
					return <PopQuizLocked module={module} />;
				}

				const renderQuiz = (answers: QuizAnswer[], quizVideos: QuizVideo[]) => (
					<PopQuiz
						answers={answers}
						quizVideos={quizVideos}
						module={module}
						modules={page.modules}
						courseId={page.courseId}
					/>
				);

				return (
					<LoadQuery
						label="Quiz answers"
						skeleton={{ className: "h-64 w-full" }}
						api={api.core.module.quizAnswers.queryOptions({
							input: { moduleId: module.id },
						})}
						empty={() => (
							<LoadQuery
								label="Quiz videos"
								skeleton={{ className: "h-64 w-full" }}
								api={api.student.getQuizVideos.queryOptions({
									input: { moduleId: module.id },
								})}
								empty={() => renderQuiz([], [])}
							>
								{(quizVideos) => renderQuiz([], quizVideos)}
							</LoadQuery>
						)}
					>
						{(answers) => (
							<LoadQuery
								label="Quiz videos"
								skeleton={{ className: "h-64 w-full" }}
								api={api.student.getQuizVideos.queryOptions({
									input: { moduleId: module.id },
								})}
								empty={() => renderQuiz(answers, [])}
							>
								{(quizVideos) => renderQuiz(answers, quizVideos)}
							</LoadQuery>
						)}
					</LoadQuery>
				);
			}}
		</LoadQuery>
	);
}
