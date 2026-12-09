"use client";

import type { Anwser, Quiz } from "backend/config";
import { CheckIcon, ListChecksIcon, PenIcon, XIcon } from "lucide-react";
import { BadgeGroup } from "@/components/custom/badge-group";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge, ColorBadge } from "@/components/ui/badge";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import {
	Item,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import type { API_Returns } from "@/lib/api";

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
	? Omit<T, K>
	: never;

export type QuizQuestion = Quiz | DistributiveOmit<Quiz, "anwser">;

type AnswerStatus =
	API_Returns["core"]["quiz"]["studentAnswers"][number]["status"];

const answerStatusVariants: Record<
	AnswerStatus,
	| "default"
	| "secondary"
	| "success"
	| "warning"
	| "destructive"
	| "info"
	| "outline"
> = {
	pending: "outline",
	answered: "secondary",
	correct: "success",
	partially_correct: "warning",
	wrong: "destructive",
	retake: "info",
};

export function AnswerStatusBadge({ status }: { status: AnswerStatus }) {
	return (
		<ColorBadge variant={answerStatusVariants[status]}>
			{status === "partially_correct" ? "Partially Correct" : status}
		</ColorBadge>
	);
}

/**
 * Renders the correct answer and the student's answer for one question.
 */
export function QuizAnswerReview({
	question,
	answer,
}: {
	question: Quiz;
	answer: Anwser;
}) {
	if (question.type === "text") {
		return (
			<ItemGroup>
				<Item variant="secondary">
					<ItemMedia variant="icon">
						<CheckIcon />
					</ItemMedia>
					<ItemContent>
						<ItemTitle>{question.anwser}</ItemTitle>
						<ItemDescription>Correct answer</ItemDescription>
					</ItemContent>
				</Item>
				<Item variant="outline">
					<ItemMedia variant="icon">
						<PenIcon />
					</ItemMedia>
					<ItemContent>
						<ItemTitle>{answer.anwser || "No answer given"}</ItemTitle>
						<ItemDescription>Student's answer</ItemDescription>
					</ItemContent>
				</Item>
			</ItemGroup>
		);
	}

	const choices =
		question.type === "choices" ? question.choices : question.options;
	const correctChoices =
		question.type === "choices" ? question.anwser : [question.anwser];
	const studentChoices =
		answer.type === "choices" ? answer.anwser : [answer.anwser];

	return (
		<ItemGroup>
			{choices.map((choice) => {
				const isCorrect = correctChoices.includes(choice);
				const isPicked = studentChoices.includes(choice);
				return (
					<Item key={choice} variant={isCorrect ? "secondary" : "outline"}>
						<ItemMedia variant="icon">
							{isCorrect ? <CheckIcon /> : <XIcon />}
						</ItemMedia>
						<ItemContent>
							<ItemTitle>{choice}</ItemTitle>
						</ItemContent>
						<BadgeGroup>
							{isPicked && (
								<ColorBadge variant="info">Student's answer</ColorBadge>
							)}
							{isCorrect && <ColorBadge variant="success">Correct</ColorBadge>}
						</BadgeGroup>
					</Item>
				);
			})}
		</ItemGroup>
	);
}

function AnswerRow({ label, correct }: { label: string; correct: boolean }) {
	return (
		<Item variant={correct ? "secondary" : "outline"}>
			<ItemMedia variant="icon">
				{correct ? <CheckIcon /> : <XIcon />}
			</ItemMedia>
			<ItemContent>
				<ItemTitle>{label}</ItemTitle>
			</ItemContent>
			{correct && <ColorBadge variant="success">Correct</ColorBadge>}
		</Item>
	);
}

export function QuizQuestionList<T extends QuizQuestion>({
	quiz,
	actions,
	children,
	selector,
	expanded,
	single,
	showAnswers = true,
}: {
	quiz: T[];
	actions?: (question: T) => React.ReactNode;
	children?: (question: T) => React.ReactNode;
	selector?: (question: T) => React.ReactNode;
	expanded?: boolean;
	single?: boolean;
	showAnswers?: boolean;
}) {
	if (quiz.length === 0) {
		return (
			<Empty>
				<EmptyHeader>
					<EmptyMedia variant="icon">
						<ListChecksIcon />
					</EmptyMedia>
					<EmptyTitle>No quiz yet</EmptyTitle>
					<EmptyDescription>
						Add questions to assess student understanding.
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		);
	}

	const expandedItems = expanded
		? quiz.map((question) => question.id)
		: undefined;

	const accordionProps = single
		? ({ type: "single", collapsible: true } as const)
		: ({ type: "multiple", defaultValue: expandedItems } as const);

	return (
		<Accordion {...accordionProps}>
			{quiz.map((question, index) => (
				<AccordionItem key={question.id} value={question.id}>
					<AccordionTrigger
						secondary={actions?.(question) ?? selector?.(question)}
						className="decoration-0"
					>
						<Badge className="min-w-16 capitalize">{question.type}</Badge>
						{index + 1}. {question.question}
					</AccordionTrigger>
					<AccordionContent className="space-y-2">
						{children?.(question)}

						{showAnswers &&
							question.type === "choices" &&
							"anwser" in question && (
								<ItemGroup>
									{question.choices.map((choice) => (
										<AnswerRow
											key={choice}
											label={choice}
											correct={question.anwser.includes(choice)}
										/>
									))}
								</ItemGroup>
							)}

						{showAnswers &&
							question.type === "options" &&
							"anwser" in question && (
								<ItemGroup>
									{question.options.map((option) => (
										<AnswerRow
											key={option}
											label={option}
											correct={question.anwser === option}
										/>
									))}
								</ItemGroup>
							)}

						{showAnswers &&
							question.type === "text" &&
							"anwser" in question && (
								<ItemGroup>
									<AnswerRow label={question.anwser} correct />
								</ItemGroup>
							)}
					</AccordionContent>
				</AccordionItem>
			))}
		</Accordion>
	);
}

export function QuizList({
	quiz,
	children,
	selector,
	single,
}: {
	quiz: Quiz[];
	single?: boolean;
	children?: (question: Quiz) => React.ReactNode;
	selector?: (question: Quiz) => React.ReactNode;
}) {
	return (
		<QuizQuestionList quiz={quiz} selector={selector} single={single}>
			{children}
		</QuizQuestionList>
	);
}
