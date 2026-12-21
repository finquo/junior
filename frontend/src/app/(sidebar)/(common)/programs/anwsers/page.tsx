"use client";

import { useMutation } from "@tanstack/react-query";
import {
	ArrowUpRightIcon,
	CheckIcon,
	CircleAlertIcon,
	FilterIcon,
	XIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AnswerStatusBadge, QuizAnswerReview } from "@/components/custom/quiz";
import {
	Frame,
	FrameActions,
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import {
	Item,
	ItemContent,
	ItemDescription,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { Toggle } from "@/components/ui/toggle";
import { api, refetchAPIs } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";
import { FetchUser } from "@/hooks/user";
import type { API_Returns } from "@/lib/api";
import { getInitials } from "@/lib/utils";

type ProgramLessonAnswer = API_Returns["core"]["quiz"]["reviewAnswers"][number];

function StudentProfileSummary({
	studentId,
	studentName,
	count,
}: {
	studentId: string;
	studentName: string;
	count: number;
}) {
	return (
		<FetchUser
			id={studentId}
			isPending={
				<Item>
					<ItemMedia>
						<Skeleton className="size-8 rounded-full" />
					</ItemMedia>
					<ItemContent>
						<ItemTitle>
							{studentName}
							<Badge variant="outline">{count}</Badge>
						</ItemTitle>
						<Skeleton className="h-3 w-32" />
					</ItemContent>
				</Item>
			}
			notFound={
				<Item>
					<ItemMedia>
						<Avatar>
							<AvatarFallback>{getInitials(studentName)}</AvatarFallback>
						</Avatar>
					</ItemMedia>
					<ItemContent>
						<ItemTitle>
							{studentName}
							<Badge variant="outline">{count}</Badge>
						</ItemTitle>
						<ItemDescription>{studentId}</ItemDescription>
					</ItemContent>
				</Item>
			}
		>
			{(user) => (
				<Item>
					<ItemMedia>
						<Avatar>
							{user.image && <AvatarImage src={user.image} alt={user.name} />}
							<AvatarFallback>{getInitials(user.name)}</AvatarFallback>
						</Avatar>
					</ItemMedia>
					<ItemContent>
						<ItemTitle>
							{user.name}
							<Badge variant="outline">{count}</Badge>
						</ItemTitle>
						<ItemDescription>{user.email}</ItemDescription>
					</ItemContent>
				</Item>
			)}
		</FetchUser>
	);
}

function LessonGradeActions({ answer }: { answer: ProgramLessonAnswer }) {
	const { mutate, isPending } = useMutation(
		api.core.quiz.grade.mutationOptions({
			onSuccess: () => refetchAPIs([api.core.quiz.reviewAnswers.queryKey()]),
		}),
	);

	if (!answer.studentId || !answer.lessonId) return null;
	const studentId = answer.studentId;
	const lessonId = answer.lessonId;

	return (
		<ButtonGroup>
			<Button
				variant="outline"
				size="sm"
				disabled={isPending || answer.status === "correct"}
				onClick={() =>
					mutate({
						studentId,
						lessonId,
						answerId: answer.id,
						status: "correct",
					})
				}
			>
				<CheckIcon />
				Correct
			</Button>
			<Button
				variant="outline"
				size="sm"
				disabled={isPending || answer.status === "partially_correct"}
				onClick={() =>
					mutate({
						studentId,
						lessonId,
						answerId: answer.id,
						status: "partially_correct",
					})
				}
			>
				Partial
			</Button>
			<Button
				variant="outline"
				size="sm"
				disabled={isPending || answer.status === "wrong"}
				onClick={() =>
					mutate({
						studentId,
						lessonId,
						answerId: answer.id,
						status: "wrong",
					})
				}
			>
				<XIcon />
				Wrong
			</Button>
		</ButtonGroup>
	);
}

function ProgramAnswerList({ answers }: { answers: ProgramLessonAnswer[] }) {
	const students = Object.values(
		answers.reduce<
			Record<
				string,
				{
					studentId: string;
					studentName: string;
					count: number;
					lessons: Record<
						string,
						{
							key: string;
							lessonName: string;
							programName: string | null;
							rows: ProgramLessonAnswer[];
						}
					>;
				}
			>
		>((result, answer) => {
			if (!answer.studentId || !answer.lessonId) return result;
			result[answer.studentId] ??= {
				studentId: answer.studentId,
				studentName: answer.studentName,
				count: 0,
				lessons: {},
			};
			const student = result[answer.studentId];
			student.count += 1;
			student.lessons[answer.lessonId] ??= {
				key: answer.lessonId,
				lessonName: answer.lessonName,
				programName: answer.programName,
				rows: [],
			};
			student.lessons[answer.lessonId].rows.push(answer);
			return result;
		}, {}),
	);

	if (students.length === 0) {
		return (
			<Empty>
				<EmptyHeader>
					<EmptyMedia variant="icon">
						<CircleAlertIcon />
					</EmptyMedia>
					<EmptyTitle>No pending program answers</EmptyTitle>
					<EmptyDescription>
						All submitted lesson quiz answers have been graded.
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		);
	}

	return (
		<Accordion
			type="multiple"
			defaultValue={students.map((student) => student.studentId)}
		>
			{students.map((student) => {
				const lessons = Object.values(student.lessons);
				return (
					<AccordionItem key={student.studentId} value={student.studentId}>
						<AccordionTrigger
							className="decoration-0"
							secondary={
								<Button variant="outline" size="icon-sm" asChild>
									<Link href={`/students/${student.studentId}` as "/"}>
										<ArrowUpRightIcon />
										<span className="sr-only">View Student Profile</span>
									</Link>
								</Button>
							}
						>
							<StudentProfileSummary
								studentId={student.studentId}
								studentName={student.studentName}
								count={student.count}
							/>
						</AccordionTrigger>
						<AccordionContent>
							<Accordion
								type="multiple"
								defaultValue={lessons.map((lesson) => lesson.key)}
							>
								{lessons.map((group) => (
									<AccordionItem key={group.key} value={group.key}>
										<AccordionTrigger className="decoration-0">
											<Badge variant="outline">{group.rows.length}</Badge>
											{group.programName ?? "Program"} · {group.lessonName}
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
																<LessonGradeActions answer={row} />
															</AccordionContent>
														</AccordionItem>
													);
												})}
											</Accordion>
										</AccordionContent>
									</AccordionItem>
								))}
							</Accordion>
						</AccordionContent>
					</AccordionItem>
				);
			})}
		</Accordion>
	);
}

export default function Page() {
	const [pendingOnly, setPendingOnly] = useState(false);

	return (
		<Frame>
			<FrameHeader>
				<FrameTitle>Program Quiz Answers</FrameTitle>
				<FrameDescription>
					Review submitted lesson quiz answers and grade responses.
				</FrameDescription>
				<FrameActions>
					<Toggle
						variant="outline"
						pressed={pendingOnly}
						onPressedChange={setPendingOnly}
					>
						<FilterIcon />
						Pending Only
					</Toggle>
				</FrameActions>
			</FrameHeader>
			<FramePanel>
				<LoadQuery
					label="program answers"
					api={api.core.quiz.reviewAnswers.queryOptions()}
					empty={() => (
						<Empty>
							<EmptyHeader>
								<EmptyMedia variant="icon">
									<CircleAlertIcon />
								</EmptyMedia>
								<EmptyTitle>No program answers yet</EmptyTitle>
								<EmptyDescription>
									Submitted lesson quiz answers will appear here for review.
								</EmptyDescription>
							</EmptyHeader>
						</Empty>
					)}
				>
					{(answers) => (
						<ProgramAnswerList
							answers={
								pendingOnly
									? answers.filter((a) => a.status === "pending")
									: answers
							}
						/>
					)}
				</LoadQuery>
			</FramePanel>
		</Frame>
	);
}
