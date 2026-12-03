"use client";

import { useMutation } from "@tanstack/react-query";
import { CheckIcon, CircleAlertIcon, XIcon } from "lucide-react";
import { AnswerStatusBadge, QuizAnswerReview } from "@/components/custom/quiz";
import {
	Frame,
	FrameDescription,
	FrameHeader,
	FramePanel,
	FrameTitle,
} from "@/components/reui/frame";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import { api, refetchAPIs } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";
import type { API_Returns } from "@/lib/api";

type ModuleAnswer = API_Returns["core"]["module"]["reviewAnswers"][number];

function GradeActions({ answer }: { answer: ModuleAnswer }) {
	const { mutate, isPending } = useMutation(
		api.core.module.gradeAnswer.mutationOptions({
			onSuccess: () => refetchAPIs([api.core.module.reviewAnswers.queryKey()]),
		}),
	);

	return (
		<ButtonGroup>
			<Button
				variant="outline"
				size="sm"
				disabled={isPending || answer.status === "correct"}
				onClick={() => mutate({ id: answer.id, status: "correct" })}
			>
				<CheckIcon />
				Correct
			</Button>
			<Button
				variant="outline"
				size="sm"
				disabled={isPending || answer.status === "wrong"}
				onClick={() => mutate({ id: answer.id, status: "wrong" })}
			>
				<XIcon />
				Wrong
			</Button>
		</ButtonGroup>
	);
}

function ModuleAnswerList({ answers }: { answers: ModuleAnswer[] }) {
	const groups = Object.values(
		answers.reduce<
			Record<
				string,
				{
					key: string;
					studentName: string;
					moduleName: string;
					courseName: string | null;
					rows: ModuleAnswer[];
				}
			>
		>((result, answer) => {
			const key = `${answer.studentId}:${answer.moduleId}`;
			result[key] ??= {
				key,
				studentName: answer.studentName,
				moduleName: answer.moduleName,
				courseName: answer.courseName,
				rows: [],
			};
			result[key].rows.push(answer);
			return result;
		}, {}),
	);

	return (
		<Accordion type="multiple" defaultValue={groups.map((group) => group.key)}>
			{groups.map((group) => (
				<AccordionItem key={group.key} value={group.key}>
					<AccordionTrigger className="decoration-0">
						<Badge variant="outline">{group.rows.length}</Badge>
						{group.studentName} · {group.courseName ?? "Course"} ·{" "}
						{group.moduleName}
					</AccordionTrigger>
					<AccordionContent>
						<Accordion type="multiple">
							{group.rows.map((row) => {
								const question = row.quiz?.find(
									(item) => item.id === row.answer?.questionId,
								);
								if (!question || !row.answer) return null;

								return (
									<AccordionItem key={row.id} value={row.id}>
										<AccordionTrigger className="decoration-0">
											<AnswerStatusBadge status={row.status} />
											{question.question}
										</AccordionTrigger>
										<AccordionContent>
											<QuizAnswerReview
												question={question}
												answer={row.answer}
											/>
											<GradeActions answer={row} />
										</AccordionContent>
									</AccordionItem>
								);
							})}
						</Accordion>
					</AccordionContent>
				</AccordionItem>
			))}
		</Accordion>
	);
}

export default function Page() {
	return (
		<Frame>
			<FrameHeader>
				<FrameTitle>Course Answers</FrameTitle>
				<FrameDescription>
					Review submitted module quiz answers and grade text responses.
				</FrameDescription>
			</FrameHeader>
			<FramePanel>
				<LoadQuery
					label="module answers"
					api={api.core.module.reviewAnswers.queryOptions()}
					empty={() => (
						<Empty>
							<EmptyHeader>
								<EmptyMedia variant="icon">
									<CircleAlertIcon />
								</EmptyMedia>
								<EmptyTitle>No module answers yet</EmptyTitle>
								<EmptyDescription>
									Submitted answers will appear here for review.
								</EmptyDescription>
							</EmptyHeader>
						</Empty>
					)}
				>
					{(answers) => <ModuleAnswerList answers={answers} />}
				</LoadQuery>
			</FramePanel>
		</Frame>
	);
}
