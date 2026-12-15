"use client";

import { useMutation } from "@tanstack/react-query";
import { pointActions } from "backend/config";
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
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "design/ui/empty";
import {
	Questionnaire,
	QuestionnaireChoice,
	QuestionnaireChoices,
	QuestionnaireError,
	QuestionnaireInput,
	QuestionnaireItem,
	QuestionnaireTitle,
} from "design/ui/questionnaire";
import { ScrollArea } from "design/ui/scroll-area";
import { toast } from "design/ui/toast";
import { ListChecksIcon, PlayIcon, RotateCcwIcon } from "lucide-react";
import { useState } from "react";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { LoadQuery } from "../../../_components/load-query";
import {
	QuizScoreCard,
	ReadOnlyQuiz,
} from "../../(course)/courses/_components/quiz-result";

type SlotRecord = API_Returns["student"]["getSlots"][number];
type QuizQuestion =
	API_Returns["student"]["getSlotQuizResults"]["quiz"][number];

function NoQuiz({
	totalQuestions,
	onStart,
}: {
	totalQuestions: number;
	onStart?: () => void;
}) {
	const hasQuiz = totalQuestions > 0;
	const questionLabel = totalQuestions === 1 ? "question" : "questions";
	const title = hasQuiz ? "No quiz submitted" : "No quiz in this lesson";
	const description = hasQuiz
		? `This lesson has ${totalQuestions} quiz ${questionLabel}, and none have been submitted yet.`
		: "This lesson doesn't have any quiz questions to complete.";

	return (
		<Empty>
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<ListChecksIcon />
				</EmptyMedia>
				<EmptyTitle>{title}</EmptyTitle>
				<EmptyDescription>{description}</EmptyDescription>
			</EmptyHeader>
			{onStart ? (
				<EmptyContent>
					<Button variant="amber" onClick={onStart}>
						<PlayIcon />
						Take quiz
					</Button>
				</EmptyContent>
			) : null}
		</Empty>
	);
}

function SlotQuizForm({
	slotId,
	lessonId,
	questions,
	onCancel,
	onDone,
}: {
	slotId: string;
	lessonId: string;
	questions: QuizQuestion[];
	onCancel?: () => void;
	onDone: () => void;
}) {
	const submit = useMutation(
		api.core.quiz.submit.mutationOptions({
			onSuccess: () => {
				void refetchAPIs([
					api.student.getSlotQuizResults.queryKey({ input: { slotId } }),
					api.student.getProgramSchedule.queryKey(),
					api.student.get.queryKey(),
					api.student.getActivity.queryKey({ input: { days: 1 } }),
					api.student.getActivity.queryKey({ input: { days: 365 } }),
					api.student.getPointsBreakdown.queryKey(),
				]);
				toast.add({ title: "Quiz submitted", type: "success" });
				onDone();
			},
			onError: (error) =>
				toast.add({
					title: "Could not submit quiz",
					description: error.message,
					type: "error",
				}),
		}),
	);

	const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const formData = new FormData(event.currentTarget);
		const answers = questions.map((question) => ({
			questionId: question.id,
			anwser:
				question.type === "choices"
					? formData.getAll(question.id).map(String)
					: String(formData.get(question.id) ?? ""),
		}));
		submit.mutate({ slotId, lessonId, answers });
	};

	return (
		<Questionnaire
			items={questions.map((question) => ({ name: question.id }))}
			onSubmit={handleSubmit}
			className="space-y-4"
		>
			<ScrollArea className="h-96 pe-4">
				<div className="space-y-4">
					{questions.map((question) => {
						const choices =
							question.type === "choices"
								? question.choices
								: question.type === "options"
									? question.options
									: [];
						const isText = question.type === "text";

						return (
							<QuestionnaireItem
								key={question.id}
								name={question.id}
								multiple={question.type === "choices"}
							>
								<QuestionnaireTitle>{question.question}</QuestionnaireTitle>
								<QuestionnaireChoices>
									{choices.map((choice) => (
										<QuestionnaireChoice key={choice} value={choice}>
											{choice}
										</QuestionnaireChoice>
									))}
									{isText && (
										<QuestionnaireInput
											placeholder="Type your answer"
											aria-label={question.question}
										/>
									)}
								</QuestionnaireChoices>
								<QuestionnaireError />
							</QuestionnaireItem>
						);
					})}
				</div>
			</ScrollArea>
			<div className="flex gap-2">
				{onCancel && (
					<Button
						type="button"
						variant="neutral"
						className="flex-1"
						onClick={onCancel}
					>
						Back to results
					</Button>
				)}
				<Button
					type="submit"
					variant="amber"
					className="flex-1"
					disabled={submit.isPending}
				>
					Submit quiz
				</Button>
			</div>
		</Questionnaire>
	);
}

export function QuizResultsDialog({
	slot,
	children,
}: {
	slot: SlotRecord;
	children: React.ReactElement;
}) {
	const [taking, setTaking] = useState(false);

	return (
		<Dialog
			onOpenChange={(open) => {
				if (!open) setTaking(false);
			}}
		>
			<DialogTrigger render={children} />
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Quiz results</DialogTitle>
					<DialogDescription>
						Your quiz status and answers for this class.
					</DialogDescription>
				</DialogHeader>
				<LoadQuery
					label="Quiz results"
					api={api.student.getSlotQuizResults.queryOptions({
						input: { slotId: slot.id },
					})}
					empty={() => <NoQuiz totalQuestions={0} />}
					errorWrapper={(c) => (
						<>
							{c}
							<DialogFooter>
								<DialogClose render={<Button variant="neutral" />}>
									Close
								</DialogClose>
							</DialogFooter>
						</>
					)}
				>
					{({ quiz, answers }) => {
						if (quiz.length === 0) {
							return (
								<>
									<NoQuiz totalQuestions={0} />
									<DialogFooter>
										<DialogClose render={<Button variant="neutral" />}>
											Close
										</DialogClose>
									</DialogFooter>
								</>
							);
						}

						const pending = quiz.filter(
							(question) =>
								!answers.some(
									(answer) =>
										answer.questionId === question.id &&
										answer.status === "correct",
								),
						);

						if (taking && pending.length > 0) {
							return (
								<>
									<SlotQuizForm
										slotId={slot.id}
										lessonId={slot.lessonId}
										questions={pending}
										onCancel={
											answers.length > 0 ? () => setTaking(false) : undefined
										}
										onDone={() => setTaking(false)}
									/>
									<DialogFooter>
										<DialogClose render={<Button variant="neutral" />}>
											Close
										</DialogClose>
									</DialogFooter>
								</>
							);
						}

						if (answers.length === 0) {
							return (
								<>
									<NoQuiz
										totalQuestions={quiz.length}
										onStart={() => setTaking(true)}
									/>
									<DialogFooter>
										<DialogClose render={<Button variant="neutral" />}>
											Close
										</DialogClose>
									</DialogFooter>
								</>
							);
						}

						return (
							<>
								<QuizScoreCard
									answers={answers}
									quiz={quiz}
									pointsPerCorrect={pointActions.lessonQuizCorrect.points}
								/>
								<ReadOnlyQuiz answers={answers} quiz={quiz} />
								<DialogFooter className="justify-between gap-2">
									<DialogClose render={<Button variant="neutral" />}>
										Close
									</DialogClose>
									{pending.length > 0 ? (
										<Button variant="amber" onClick={() => setTaking(true)}>
											<RotateCcwIcon />
											Retake quiz
										</Button>
									) : null}
								</DialogFooter>
							</>
						);
					}}
				</LoadQuery>
			</DialogContent>
		</Dialog>
	);
}
