"use client";

import type { QuizMessage } from "backend/config";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { api, refetchAPIs } from "@/hooks/api";
import { RenderWhenRole } from "@/hooks/role";
import { useCall } from "./hooks";
import {
	parseQuizAnswerMessage,
	parseQuizMessage,
	QuizMessageCard,
} from "./quiz-message";
import { QuizPicker } from "./quiz-picker";
import { QuizResult } from "./quiz-result";

type AnswerResult = { slotId: string; lessonId: string; quizIds: string[] };

/** Students get a dialog the moment a quiz arrives; teachers get one with the graded answers when a student answers. */
export function QuizPopup() {
	const { messages, myself, sendChat, connected } = useCall();
	const historyLoaded = useRef(false);
	const myUserId = myself?.userId.toString();
	const [queue, setQueue] = useState<QuizMessage[]>([]);
	const [result, setResult] = useState<AnswerResult | null>(null);
	const initial = useRef<Set<string> | null>(null);
	const seen = useRef(new Set<string>());

	useEffect(() => {
		if (!connected) return;

		// On connect the chat history replaces `messages` one render later (even when empty), so skip the first run and snapshot the second.
		// Only messages that arrive after that snapshot pop up, including the very first quiz of an empty chat.
		if (!historyLoaded.current) {
			historyLoaded.current = true;
			return;
		}
		if (initial.current === null) {
			initial.current = new Set(messages.map((message) => message.id));
			return;
		}

		for (const message of messages) {
			if (initial.current.has(message.id) || seen.current.has(message.id))
				continue;
			seen.current.add(message.id);
			if (message.senderId === myUserId) continue;

			const quiz = parseQuizMessage(message.text);
			if (quiz) setQueue((pending) => [...pending, quiz]);

			// A student sends one answer message per question, so answers of the same quiz are merged into one popup.
			const answer = parseQuizAnswerMessage(message.text);
			if (answer) {
				void refetchAPIs([
					api.core.quiz.answers.queryKey({ input: { slotId: answer.slotId } }),
				]);
				setResult((current) => {
					const sameQuiz =
						current?.slotId === answer.slotId &&
						current.lessonId === answer.lessonId;
					const quizIds = sameQuiz ? current.quizIds : [];
					return {
						slotId: answer.slotId,
						lessonId: answer.lessonId,
						quizIds: [...new Set([...quizIds, answer.questionId])],
					};
				});
			}
		}
	}, [messages, myUserId, connected]);

	const quiz = queue[0];

	return (
		<>
			<RenderWhenRole role="student">
				<Dialog
					open={queue.length > 0}
					onOpenChange={(open) => {
						if (!open) setQueue((pending) => pending.slice(1));
					}}
				>
					{quiz && (
						<DialogContent>
							<DialogHeader>
								<DialogTitle>New quiz</DialogTitle>
								<DialogDescription>
									A quiz was sent in the chat. You can also find it there.
								</DialogDescription>
							</DialogHeader>
							<QuizMessageCard message={quiz} onSend={sendChat} />
							<DialogFooter>
								<DialogClose asChild>
									<Button variant="secondary">Close</Button>
								</DialogClose>
							</DialogFooter>
						</DialogContent>
					)}
				</Dialog>
			</RenderWhenRole>
			<RenderWhenRole role={["teacher", "scheduler", "admin"]}>
				<Dialog
					open={result !== null}
					onOpenChange={(open) => {
						if (!open) setResult(null);
					}}
				>
					{result && (
						<DialogContent>
							<DialogHeader>
								<DialogTitle>Quiz answered</DialogTitle>
								<DialogDescription>
									The student submitted their answers.
								</DialogDescription>
							</DialogHeader>
							<QuizResult
								slotId={result.slotId}
								lessonId={result.lessonId}
								quizIds={result.quizIds}
							/>
							<DialogFooter>
								<DialogClose asChild>
									<Button variant="secondary">Close</Button>
								</DialogClose>
								<QuizPicker slotId={result.slotId} onSend={sendChat}>
									<Button>Send quiz again</Button>
								</QuizPicker>
							</DialogFooter>
						</DialogContent>
					)}
				</Dialog>
			</RenderWhenRole>
		</>
	);
}
