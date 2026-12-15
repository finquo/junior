"use client";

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
import { Button } from "design/ui/button";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "design/ui/item";
import { ScrollArea } from "design/ui/scroll-area";
import {
	CircleCheckIcon,
	CircleQuestionMarkIcon,
	StarIcon,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import type { API_Returns } from "@/lib/api";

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

export function QuizScoreCard({
	answers,
	quiz,
	onRetake,
	pointsPerCorrect = pointActions.quizCorrect.points,
}: {
	answers: QuizAnswer[];
	quiz: QuizQuestion[];
	onRetake?: () => void;
	pointsPerCorrect?: number;
}) {
	const correct = answers.filter((answer) =>
		quiz.some(
			(question) =>
				question.id === answer.questionId && answer.status === "correct",
		),
	).length;
	const earnedPoints = correct * pointsPerCorrect;
	const totalPoints = quiz.length * pointsPerCorrect;

	return (
		<div className="grid grid-cols-1 gap-4 md:grid-cols-2 [&>*]:w-full">
			<Attachment
				variant={quiz.length === correct ? "main" : "main-muted"}
				size="sm"
			>
				<AttachmentMedia variant="image">
					<CircleCheckIcon />
				</AttachmentMedia>
				<AttachmentContent>
					<AttachmentTitle>Correct answers</AttachmentTitle>
					<AttachmentDescription>
						{correct}/{quiz.length}
					</AttachmentDescription>
				</AttachmentContent>
				{onRetake && (
					<AttachmentActions>
						<Button size="sm" variant="neutral" onClick={onRetake}>
							Retake
						</Button>
					</AttachmentActions>
				)}
			</Attachment>
			<Attachment
				variant={earnedPoints === totalPoints ? "main" : "main-muted"}
				size="sm"
			>
				<AttachmentMedia variant="image">
					<StarIcon />
				</AttachmentMedia>
				<AttachmentContent>
					<AttachmentTitle>Points</AttachmentTitle>
					<AttachmentDescription>
						{earnedPoints}/{totalPoints}
					</AttachmentDescription>
				</AttachmentContent>
			</Attachment>
		</div>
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
		<ScrollArea className={"h-96 pe-4"}>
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
						<Item size={"sm"} variant={"neutral"} key={question.id}>
							<ItemMedia variant={"icon"}>
								<CircleQuestionMarkIcon />
							</ItemMedia>
							<ItemContent>
								<ItemTitle>{question.question}</ItemTitle>
								<Separator />
								<ItemDescription>{value}</ItemDescription>
							</ItemContent>
							<Badge
								variant={status === "correct" ? "main" : "default"}
								className="self-end"
							>
								{statusLabel}
							</Badge>
						</Item>
					);
				})}
			</ItemGroup>
		</ScrollArea>
	);
}
