"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import type { QuizAnswerMessage, QuizMessage } from "backend/config";
import { quizAnswerMessageZod, quizMessageZod } from "backend/config";
import { useState } from "react";
import { sileo as toast } from "sileo";
import { Alert, AlertTitle } from "@/components/ui/alert";
import {
	Item,
	ItemContent,
	ItemDescription,
	ItemTitle,
} from "@/components/ui/item";
import {
	Questionnaire,
	QuestionnaireActions,
	QuestionnaireChoice,
	QuestionnaireChoices,
	QuestionnaireError,
	QuestionnaireInput,
	QuestionnaireItem,
	QuestionnaireNext,
	QuestionnairePrevious,
	QuestionnaireProgress,
	QuestionnaireSkip,
	QuestionnaireSubmit,
	QuestionnaireTitle,
} from "@/components/ui/questionnaire";
import { Skeleton } from "@/components/ui/skeleton";
import { api, refetchAPIs } from "@/hooks/api";
import { RenderWhenRole } from "@/hooks/role";
import { QuizResult, QuizStatusBadge } from "./quiz-result";

export function parseQuizMessage(text: string): QuizMessage | null {
	try {
		const parsed = quizMessageZod.safeParse(JSON.parse(text));
		return parsed.success ? parsed.data : null;
	} catch {
		return null;
	}
}

export function parseQuizAnswerMessage(text: string): QuizAnswerMessage | null {
	try {
		const parsed = quizAnswerMessageZod.safeParse(JSON.parse(text));
		return parsed.success ? parsed.data : null;
	} catch {
		return null;
	}
}

export function QuizMessageCard({
	message,
	onSend,
}: {
	message: QuizMessage;
	onSend?: (text: string) => void;
}) {
	const { data: questions, isPending } = useQuery(
		api.core.quiz.get.queryOptions({
			input: { lessonId: message.lessonId, quizIds: message.quizIds },
		}),
	);

	if (isPending) {
		return (
			<>
				<Skeleton className="h-4 w-full" />
				<Skeleton className="h-4 w-2/3" />
			</>
		);
	}

	if (!questions) {
		return (
			<Alert>
				<AlertTitle>Questions not found</AlertTitle>
			</Alert>
		);
	}

	return (
		<RenderWhenRole
			role="student"
			fallback={<QuizReadonly questions={questions} />}
		>
			<QuizAnswer message={message} questions={questions} onSend={onSend} />
		</RenderWhenRole>
	);
}

type QuizQuestion = {
	id: string;
	question: string;
} & (
	| {
			type: "choices";
			choices: string[];
	  }
	| {
			type: "options";
			options: string[];
	  }
	| {
			type: "text";
	  }
);

function QuizReadonly({ questions }: { questions: QuizQuestion[] }) {
	return (
		<Questionnaire items={questions.map((q) => ({ name: q.id }))}>
			<QuestionnaireProgress />
			{questions.map((question) => {
				const choices =
					question.type === "choices"
						? question.choices
						: question.type === "options"
							? question.options
							: [];
				const isText = question.type === "text";

				return (
					<QuestionnaireItem key={question.id} name={question.id}>
						<QuestionnaireTitle>{question.question}</QuestionnaireTitle>
						<QuestionnaireChoices>
							{choices.map((choice) => (
								<QuestionnaireChoice key={choice} value={choice} disabled>
									{choice}
								</QuestionnaireChoice>
							))}
							{isText && (
								<QuestionnaireInput
									aria-label={question.question}
									disabled
									placeholder="Type the answer"
								/>
							)}
						</QuestionnaireChoices>
					</QuestionnaireItem>
				);
			})}
			<QuestionnaireActions>
				<QuestionnairePrevious />
				<QuestionnaireSkip onSubmit={(e) => e.preventDefault()} />
				<QuestionnaireNext />
				<QuestionnaireSubmit disabled />
			</QuestionnaireActions>
		</Questionnaire>
	);
}

function QuizAnswer({
	message,
	questions,
	onSend,
}: {
	message: QuizMessage;
	questions: QuizQuestion[];
	onSend?: (text: string) => void;
}) {
	const [submitted, setSubmitted] = useState(false);
	const submit = useMutation(
		api.core.quiz.submit.mutationOptions({
			onSuccess: async () => {
				await refetchAPIs([
					api.core.quiz.answers.queryKey({ input: { slotId: message.slotId } }),
				]);
				toast.success({ title: "Answers submitted" });
			},
			onError: (error) =>
				toast.error({ title: "Could not submit", description: error.message }),
		}),
	);

	async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();

		const formData = new FormData(event.currentTarget);
		const answers = questions.map((question) => ({
			questionId: question.id,
			anwser:
				question.type === "choices"
					? formData.getAll(question.id).map(String)
					: String(formData.get(question.id) ?? ""),
		}));

		try {
			await submit.mutateAsync({
				slotId: message.slotId,
				lessonId: message.lessonId,
				answers,
			});
		} catch {
			return;
		}

		for (const answer of answers) {
			onSend?.(
				JSON.stringify({
					type: "quiz_answer",
					slotId: message.slotId,
					lessonId: message.lessonId,
					questionId: answer.questionId,
					anwser: answer.anwser,
				} satisfies QuizAnswerMessage),
			);
		}

		setSubmitted(true);
	}

	if (submitted) {
		return (
			<QuizResult
				slotId={message.slotId}
				lessonId={message.lessonId}
				quizIds={message.quizIds}
			/>
		);
	}

	return (
		<Questionnaire
			items={questions.map((q) => ({ name: q.id }))}
			onSubmit={handleSubmit}
		>
			<QuestionnaireProgress />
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
									placeholder="Type your anwser"
									aria-label={question.question}
								/>
							)}
						</QuestionnaireChoices>
						<QuestionnaireError />
					</QuestionnaireItem>
				);
			})}
			<QuestionnaireActions>
				<QuestionnairePrevious />
				<QuestionnaireNext />
				<QuestionnaireSkip />
				<QuestionnaireSubmit disabled={submit.isPending} />
			</QuestionnaireActions>
		</Questionnaire>
	);
}

export function QuizAnswerCard({ message }: { message: QuizAnswerMessage }) {
	const { data: questions, isPending } = useQuery(
		api.core.quiz.get.queryOptions({
			input: { lessonId: message.lessonId, quizIds: [message.questionId] },
		}),
	);
	const { data: rows } = useQuery(
		api.core.quiz.answers.queryOptions({ input: { slotId: message.slotId } }),
	);

	if (isPending) return <Skeleton className="h-4 w-full" />;

	const question = questions?.[0];
	if (!question) return null;

	const row = rows?.find((item) => item.answer?.questionId === question.id);
	const values = [message.anwser].flat().filter(Boolean);

	return (
		<Item variant="outline" size="sm">
			<ItemContent>
				<ItemTitle>{question.question}</ItemTitle>
				{values.length === 0 && (
					<ItemDescription>No answer given</ItemDescription>
				)}
				{values.map((value) => (
					<ItemDescription key={value}>{value}</ItemDescription>
				))}
				<QuizStatusBadge status={row?.status ?? "pending"} />
			</ItemContent>
		</Item>
	);
}
