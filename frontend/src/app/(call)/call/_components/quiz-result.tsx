"use client";

import { Badge } from "@/components/ui/badge";
import {
	Item,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemTitle,
} from "@/components/ui/item";
import { api } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";

const statusLabel = {
	pending: "Pending",
	answered: "Awaiting review",
	correct: "Correct",
	partially_correct: "Partially correct",
	wrong: "Wrong",
	retake: "Retake",
} as const;

const statusVariant = {
	pending: "secondary",
	answered: "secondary",
	correct: "success",
	partially_correct: "warning",
	wrong: "destructive",
	retake: "warning",
} as const;

export function QuizStatusBadge({
	status,
}: {
	status: keyof typeof statusLabel;
}) {
	return <Badge variant={statusVariant[status]}>{statusLabel[status]}</Badge>;
}

/** Read-only answers of one slot with their correctness, limited to the given questions. */
export function QuizResult({
	slotId,
	lessonId,
	quizIds,
}: {
	slotId: string;
	lessonId: string;
	quizIds: string[];
}) {
	return (
		<LoadQuery
			label="Quiz answers"
			api={api.core.quiz.answers.queryOptions({ input: { slotId } })}
		>
			{(rows) => (
				<LoadQuery
					label="Quiz"
					api={api.core.quiz.get.queryOptions({
						input: { lessonId, quizIds },
					})}
				>
					{(questions) => (
						<ItemGroup>
							{questions.map((question) => {
								const row = rows.find(
									(item) => item.answer?.questionId === question.id,
								);
								const values = [row?.answer?.anwser].flat().filter(Boolean);

								return (
									<Item key={question.id} variant="outline" size="sm">
										<ItemContent>
											<ItemTitle>{question.question}</ItemTitle>
											{values.length === 0 && (
												<ItemDescription>No answer given</ItemDescription>
											)}
											{values.map((value) => (
												<ItemDescription key={value}>{value}</ItemDescription>
											))}
										</ItemContent>
										<QuizStatusBadge status={row?.status ?? "pending"} />
									</Item>
								);
							})}
						</ItemGroup>
					)}
				</LoadQuery>
			)}
		</LoadQuery>
	);
}
