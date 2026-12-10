"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { pointActions } from "backend/config";
import {
	Attachment,
	AttachmentActions,
	AttachmentContent,
	AttachmentDescription,
	AttachmentMedia,
	AttachmentTitle,
} from "design/ui/attachment";
import { Badge } from "design/ui/badge";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "design/ui/dialog";
import { toast } from "design/ui/toast";
import { ListChecksIcon } from "lucide-react";
import { useState } from "react";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { LoadQuery } from "../../../../_components/load-query";
import { refreshProgress } from "../../_components/refresh-progress";
import { QuizAnswerForm } from "./quiz";
import { getQuizState, QuizScoreCard, ReadOnlyQuiz } from "./quiz-result";

type QuizQuestion =
	API_Returns["student"]["getCourseVideoGroups"][number]["quiz"][number];

function CourseQuizForm({
	courseId,
	questions,
	onSubmitted,
}: {
	courseId: string;
	questions: QuizQuestion[];
	onSubmitted?: () => void;
}) {
	const submit = useMutation(
		api.core.course.quizSubmit.mutationOptions({
			onSuccess: () => {
				void refetchAPIs([
					api.core.course.quizAnswers.queryKey({ input: { courseId } }),
				]);
				refreshProgress();
				onSubmitted?.();
				toast.add({ title: "Answers submitted", type: "success" });
			},
			onError: (error) =>
				toast.add({
					title: "Could not submit answers",
					description: error.message,
					type: "error",
				}),
		}),
	);

	return (
		<QuizAnswerForm
			questions={questions}
			isSubmitting={submit.isPending}
			onSubmit={(answers) => submit.mutateAsync({ courseId, answers })}
		/>
	);
}

export function CourseQuizDialog({
	courseId,
	canAttempt,
	quiz,
	children,
}: {
	courseId: string;
	canAttempt: boolean;
	quiz: QuizQuestion[];
	children: React.ReactElement;
}) {
	const [retaking, setRetaking] = useState(false);
	const dialogMessage = canAttempt
		? "Complete the quiz or review your submitted answers."
		: "Finish every module to unlock the course quiz.";
	const quizForm = (
		<CourseQuizForm
			courseId={courseId}
			questions={quiz}
			onSubmitted={() => setRetaking(false)}
		/>
	);

	return (
		<Dialog onOpenChange={(open) => !open && setRetaking(false)}>
			<DialogTrigger
				nativeButton={false}
				aria-label={canAttempt ? "Open course quiz" : "Read quiz requirements"}
				render={children}
			/>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Course Quiz</DialogTitle>
					<DialogDescription>{dialogMessage}</DialogDescription>
				</DialogHeader>
				{canAttempt && (
					<LoadQuery
						label="Quiz answers"
						skeleton={{ className: "h-48 w-full" }}
						api={api.core.course.quizAnswers.queryOptions({
							input: { courseId },
						})}
						empty={() => quizForm}
					>
						{(answers) => {
							const { hasAnswers, hasMissing, needsRetake } = getQuizState(
								answers,
								quiz,
								canAttempt,
							);
							if (!hasAnswers || hasMissing || retaking) return quizForm;

							return (
								<div className="space-y-3">
									<QuizScoreCard
										answers={answers}
										quiz={quiz}
										pointsPerCorrect={pointActions.courseQuizCorrect.points}
										onRetake={needsRetake ? () => setRetaking(true) : undefined}
									/>
									<ReadOnlyQuiz answers={answers} quiz={quiz} />
								</div>
							);
						}}
					</LoadQuery>
				)}
			</DialogContent>
		</Dialog>
	);
}

export function CourseQuizItem({
	courseId,
	quiz,
	canAttempt,
	thumbnail,
}: {
	courseId: string;
	quiz: QuizQuestion[];
	canAttempt: boolean;
	thumbnail?: boolean;
}) {
	// Same key as the dialog, so submitting there flips this item to done.
	const { data: answers = [] } = useQuery({
		...api.core.course.quizAnswers.queryOptions({ input: { courseId } }),
		enabled: canAttempt,
	});
	const { status } = getQuizState(answers, quiz, canAttempt);

	const title = status === "Retake" ? "Retake course quiz" : "Course quiz";
	const description =
		status === "Locked"
			? "Finish every module to unlock the course quiz."
			: status === "Ready"
				? `Answer ${quiz.length} questions to show what you learned.`
				: status === "Retake"
					? "Review your answers and try again."
					: status === "Correct"
						? "All your answers are correct."
						: "Your text answers are waiting for mentor review.";

	return (
		<CourseQuizDialog courseId={courseId} canAttempt={canAttempt} quiz={quiz}>
			<Attachment
				variant={thumbnail ? "main-inverted" : "main"}
				orientation={thumbnail ? "thumbnail" : "horizontal"}
			>
				<AttachmentMedia variant={thumbnail ? "thumbnail" : "icon"}>
					<ListChecksIcon />
				</AttachmentMedia>
				<AttachmentContent className="flex flex-col">
					<AttachmentTitle>{title}</AttachmentTitle>
					<AttachmentDescription>{description}</AttachmentDescription>
				</AttachmentContent>
				<AttachmentActions>
					<Badge
						variant={
							status === "Correct"
								? "neutral"
								: status === "Retake" || status === "Locked"
									? "orange"
									: status === "Ready"
										? "violet"
										: "amber"
						}
					>
						{status}
					</Badge>
				</AttachmentActions>
			</Attachment>
		</CourseQuizDialog>
	);
}
