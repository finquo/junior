"use client";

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
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "design/ui/empty";
import { ListChecksIcon } from "lucide-react";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { LoadQuery } from "../../../_components/load-query";
import { ReadOnlyQuiz } from "../../(course)/courses/_components/quiz-result";

type SlotRecord = API_Returns["student"]["getSlots"][number];

function NoQuiz() {
	return (
		<Empty>
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<ListChecksIcon />
				</EmptyMedia>
				<EmptyTitle>No quiz answers</EmptyTitle>
				<EmptyDescription>
					You haven't answered a quiz for this class.
				</EmptyDescription>
			</EmptyHeader>
		</Empty>
	);
}

export function QuizResultsDialog({ slot }: { slot: SlotRecord }) {
	return (
		<Dialog>
			<DialogTrigger render={<Button size="sm" variant="neutral" />}>
				Quiz results
			</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Quiz results</DialogTitle>
					<DialogDescription>
						The answers you gave in this class.
					</DialogDescription>
				</DialogHeader>
				<LoadQuery
					label="Quiz answers"
					skeleton={{ className: "h-48 w-full" }}
					api={api.core.quiz.answers.queryOptions({
						input: { slotId: slot.id },
					})}
					empty={() => <NoQuiz />}
				>
					{(rows) => {
						const answers = rows.flatMap((row) =>
							row.answer
								? [
										{
											questionId: row.answer.questionId,
											status: row.status,
											answer: row.answer,
										},
									]
								: [],
						);

						return (
							<LoadQuery
								label="Quiz"
								skeleton={{ className: "h-48 w-full" }}
								api={api.core.quiz.get.queryOptions({
									input: {
										lessonId: slot.lessonId,
										quizIds: answers.map((answer) => answer.questionId),
									},
								})}
								empty={() => <NoQuiz />}
							>
								{(quiz) => <ReadOnlyQuiz answers={answers} quiz={quiz} />}
							</LoadQuery>
						);
					}}
				</LoadQuery>
				<DialogFooter>
					<DialogClose render={<Button variant="neutral" />}>Close</DialogClose>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
