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
import {
	Item,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemTitle,
} from "design/ui/item";
import { ScrollArea } from "design/ui/scroll-area";
import { toast } from "design/ui/toast";
import { BookOpenCheckIcon } from "lucide-react";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { LoadQuery } from "../../../../_components/load-query";
import { QuizAnswerForm } from "./quiz";

type QuizQuestion =
	API_Returns["student"]["getCourseVideoGroups"][number]["quiz"][number];
type QuizAnswer = API_Returns["core"]["module"]["quizAnswers"][number];

export function getQuizState(
	answers: QuizAnswer[],
	quiz: QuizQuestion[],
	canAttempt: boolean,
) {
	const hasAnswers = answers.some((answer) =>
		quiz.some((question) => question.id === answer.questionId),
	);
	const hasMissing = quiz.some(
		(question) => !answers.some((answer) => answer.questionId === question.id),
	);
	const needsRetake =
		hasMissing ||
		answers.some(
			(answer) =>
				quiz.some((question) => question.id === answer.questionId) &&
				["wrong", "partially_correct", "retake"].includes(answer.status),
		);
	const passed =
		!hasMissing &&
		quiz.every((question) =>
			answers.some(
				(answer) =>
					answer.questionId === question.id && answer.status === "correct",
			),
		);
	const status = !hasAnswers
		? canAttempt
			? "Ready"
			: "Locked"
		: needsRetake
			? "Retake"
			: passed
				? "Correct"
				: "Answered";

	return { hasAnswers, hasMissing, needsRetake, passed, status };
}

function ModuleQuizForm({
	courseId,
	moduleId,
	questions,
}: {
	courseId: string;
	moduleId: string;
	questions: QuizQuestion[];
}) {
	const submit = useMutation(
		api.core.module.quizSubmit.mutationOptions({
			onSuccess: () => {
				void refetchAPIs([
					api.core.module.quizAnswers.queryKey({ input: { moduleId } }),
					api.student.getCourseVideoGroups.queryKey({ input: { courseId } }),
				]);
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

export function ReadOnlyQuiz({
	answers,
	quiz,
}: {
	answers: QuizAnswer[];
	quiz: QuizQuestion[];
}) {
	return (
		<ScrollArea className={"h-100 pe-4"}>
			<ItemGroup>
				{quiz.map((question) => {
					const answer = answers.find(
						(item) => item.questionId === question.id,
					);
					const response = answer?.answer?.anwser;
					const value = Array.isArray(response)
						? response.join(", ") || "No answer given"
						: response || "No answer given";
					const status = answer?.status ?? "pending";
					const statusLabel =
						status === "partially_correct" ? "Partially correct" : status;

					return (
						<Item variant={"main"} key={question.id}>
							<ItemContent>
								<ItemTitle>{question.question}</ItemTitle>
								<ItemDescription>Your answer: {value}</ItemDescription>
							</ItemContent>
							<Badge variant={status === "correct" ? "neutral" : "amber"}>
								{statusLabel}
							</Badge>
						</Item>
					);
				})}
			</ItemGroup>
		</ScrollArea>
	);
}

function ModuleQuizDialog({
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
	const dialogMessage = !videosAttended
		? "Watch the videos to attend the quiz and unlock next module."
		: !moduleUnlocked
			? "Complete the previous module to unlock this quiz."
			: "Complete the quiz or review your submitted answers.";
	const quizForm = (
		<ModuleQuizForm courseId={courseId} moduleId={moduleId} questions={quiz} />
	);

	return (
		<Dialog>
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
							if (!hasAnswers || hasMissing || needsRetake) return quizForm;

							return <ReadOnlyQuiz answers={answers} quiz={quiz} />;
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
