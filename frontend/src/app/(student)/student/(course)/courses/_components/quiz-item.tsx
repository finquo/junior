"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import {
	Attachment,
	AttachmentActions,
	AttachmentContent,
	AttachmentDescription,
	AttachmentMedia,
	AttachmentTitle,
} from "design/ui/attachment";
import { Badge } from "design/ui/badge";
import { Button } from "design/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "design/ui/dialog";
import { toast } from "design/ui/toast";
import { BookOpenCheckIcon } from "lucide-react";
import { useState } from "react";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { LoadQuery } from "../../../../_components/load-query";
import { refreshProgress } from "../../_components/refresh-progress";
import { QuizAnswerForm } from "./quiz";
import { getQuizState, QuizScoreCard, ReadOnlyQuiz } from "./quiz-result";

type QuizQuestion =
	API_Returns["student"]["getCourseVideoGroups"][number]["quiz"][number];

export function ModuleQuizForm({
	courseId,
	moduleId,
	questions,
	onSubmitted,
}: {
	courseId: string;
	moduleId: string;
	questions: QuizQuestion[];
	onSubmitted?: () => void;
}) {
	const submit = useMutation(
		api.core.module.quizSubmit.mutationOptions({
			onSuccess: () => {
				void refetchAPIs([
					api.core.module.quizAnswers.queryKey({ input: { moduleId } }),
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
			onSubmit={(answers) => submit.mutateAsync({ moduleId, answers })}
		/>
	);
}

export function ModuleQuizDialog({
	courseId,
	moduleId,
	moduleUnlocked,
	quiz,
	videosAttended,
	children,
}: {
	courseId: string;
	moduleId: string;
	moduleUnlocked: boolean;
	quiz: QuizQuestion[];
	videosAttended: boolean;
	children: React.ReactElement;
}) {
	const [retaking, setRetaking] = useState(false);
	const dialogMessage = !videosAttended
		? "Watch the videos to attend the quiz and unlock next module."
		: !moduleUnlocked
			? "Complete the previous module to unlock this quiz."
			: "Complete the quiz or review your submitted answers.";
	const quizForm = (
		<ModuleQuizForm
			courseId={courseId}
			moduleId={moduleId}
			questions={quiz}
			onSubmitted={() => setRetaking(false)}
		/>
	);

	return (
		<Dialog onOpenChange={(open) => !open && setRetaking(false)}>
			<DialogTrigger
				nativeButton={false}
				aria-label={
					moduleUnlocked && videosAttended
						? "Open module quiz"
						: "Read quiz requirements"
				}
				render={children}
			/>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Module Quiz</DialogTitle>
					<DialogDescription>{dialogMessage}</DialogDescription>
				</DialogHeader>
				{videosAttended && moduleUnlocked && (
					<LoadQuery
						label="Quiz answers"
						skeleton={{ className: "h-48 w-full" }}
						api={api.core.module.quizAnswers.queryOptions({
							input: { moduleId },
						})}
						empty={() => quizForm}
					>
						{(answers) => {
							const { hasAnswers, hasMissing, needsRetake } = getQuizState(
								answers,
								quiz,
								videosAttended,
							);
							if (!hasAnswers || hasMissing || retaking) return quizForm;

							return (
								<div className="flex flex-col gap-3">
									<QuizScoreCard
										answers={answers}
										quiz={quiz}
										onRetake={needsRetake ? () => setRetaking(true) : undefined}
									/>
									<ReadOnlyQuiz answers={answers} quiz={quiz} />
								</div>
							);
						}}
					</LoadQuery>
				)}
				<DialogFooter>
					<DialogClose render={<Button variant="neutral" />}>Close</DialogClose>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

export function ModuleQuizItem({
	courseId,
	moduleId,
	quiz,
	moduleUnlocked,
	videosAttended,
	thumbnail,
}: {
	courseId: string;
	moduleId: string;
	quiz: QuizQuestion[];
	moduleUnlocked: boolean;
	thumbnail?: boolean;
	videosAttended: boolean;
}) {
	const canAttempt = moduleUnlocked && videosAttended;
	// Same key as the dialog, so submitting there flips this item to done.
	const { data: answers = [] } = useQuery(
		api.core.module.quizAnswers.queryOptions({ input: { moduleId } }),
	);
	const { status } = getQuizState(answers, quiz, canAttempt);

	const title = status === "Retake" ? "Retake quiz" : "Module quiz";
	const description =
		status === "Locked"
			? "Finish this module's videos and unlock it to start the quiz."
			: status === "Ready"
				? `Answer ${quiz.length} questions to show what you learned.`
				: status === "Retake"
					? "Review your answers and try again."
					: status === "Correct"
						? "All your answers are correct."
						: "Your text answers are waiting for mentor review.";

	const badge = (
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
	);

	return (
		<ModuleQuizDialog
			courseId={courseId}
			moduleId={moduleId}
			moduleUnlocked={moduleUnlocked}
			quiz={quiz}
			videosAttended={videosAttended}
		>
			<Attachment
				variant={thumbnail ? "main-inverted" : "main"}
				orientation={thumbnail ? "thumbnail" : "horizontal"}
			>
				<AttachmentMedia variant={thumbnail ? "thumbnail" : "icon"}>
					<BookOpenCheckIcon />
				</AttachmentMedia>
				<AttachmentContent>
					<AttachmentTitle>{title}</AttachmentTitle>
					<AttachmentDescription>{description}</AttachmentDescription>
					{thumbnail && badge}
				</AttachmentContent>
				{!thumbnail && <AttachmentActions>{badge}</AttachmentActions>}
			</Attachment>
		</ModuleQuizDialog>
	);
}
