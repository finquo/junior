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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Toggle } from "@/components/ui/toggle";
import { api, refetchAPIs } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";
import { FetchUser } from "@/hooks/user";
import type { API_Returns } from "@/lib/api";
import { getInitials } from "@/lib/utils";

type ModuleAnswer = API_Returns["core"]["module"]["reviewAnswers"][number];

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
	const students = Object.values(
		answers.reduce<
			Record<
				string,
				{
					studentId: string;
					studentName: string;
					count: number;
					modules: Record<
						string,
						{
							key: string;
							moduleName: string;
							courseName: string | null;
							rows: ModuleAnswer[];
						}
					>;
				}
			>
		>((result, answer) => {
			result[answer.studentId] ??= {
				studentId: answer.studentId,
				studentName: answer.studentName,
				count: 0,
				modules: {},
			};
			const student = result[answer.studentId];
			student.count += 1;
			student.modules[answer.moduleId] ??= {
				key: answer.moduleId,
				moduleName: answer.moduleName,
				courseName: answer.courseName,
				rows: [],
			};
			student.modules[answer.moduleId].rows.push(answer);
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
					<EmptyTitle>No pending module answers</EmptyTitle>
					<EmptyDescription>
						All submitted module answers have been graded.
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
				const modules = Object.values(student.modules);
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
								defaultValue={modules.map((mod) => mod.key)}
							>
								{modules.map((group) => (
									<AccordionItem key={group.key} value={group.key}>
										<AccordionTrigger className="decoration-0">
											<Badge variant="outline">{group.rows.length}</Badge>
											{group.courseName ?? "Course"} · {group.moduleName}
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
						</AccordionContent>
					</AccordionItem>
				);
			})}
		</Accordion>
	);
}

type CourseAnswer = API_Returns["core"]["course"]["reviewAnswers"][number];

function CourseGradeActions({ answer }: { answer: CourseAnswer }) {
	const { mutate, isPending } = useMutation(
		api.core.course.gradeAnswer.mutationOptions({
			onSuccess: () => refetchAPIs([api.core.course.reviewAnswers.queryKey()]),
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

function CourseAnswerList({ answers }: { answers: CourseAnswer[] }) {
	const students = Object.values(
		answers.reduce<
			Record<
				string,
				{
					studentId: string;
					studentName: string;
					count: number;
					courses: Record<
						string,
						{
							key: string;
							courseName: string;
							rows: CourseAnswer[];
						}
					>;
				}
			>
		>((result, answer) => {
			result[answer.studentId] ??= {
				studentId: answer.studentId,
				studentName: answer.studentName,
				count: 0,
				courses: {},
			};
			const student = result[answer.studentId];
			student.count += 1;
			student.courses[answer.courseId] ??= {
				key: answer.courseId,
				courseName: answer.courseName,
				rows: [],
			};
			student.courses[answer.courseId].rows.push(answer);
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
					<EmptyTitle>No pending course answers</EmptyTitle>
					<EmptyDescription>
						All submitted course answers have been graded.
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
				const courses = Object.values(student.courses);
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
								defaultValue={courses.map((course) => course.key)}
							>
								{courses.map((group) => (
									<AccordionItem key={group.key} value={group.key}>
										<AccordionTrigger className="decoration-0">
											<Badge variant="outline">{group.rows.length}</Badge>
											{group.courseName}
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
																<CourseGradeActions answer={row} />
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
		<Tabs defaultValue="modules">
			<Frame>
				<FrameHeader>
					<FrameTitle>Quiz Answers</FrameTitle>
					<FrameDescription>
						Review submitted quiz answers and grade text responses.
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
					<TabsList>
						<TabsTrigger value="modules">Module</TabsTrigger>
						<TabsTrigger value="course">Course</TabsTrigger>
					</TabsList>
				</FrameHeader>
				<FramePanel>
					<TabsContent value="modules">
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
							{(answers) => (
								<ModuleAnswerList
									answers={
										pendingOnly
											? answers.filter((a) => a.status === "pending")
											: answers
									}
								/>
							)}
						</LoadQuery>
					</TabsContent>
					<TabsContent value="course">
						<LoadQuery
							label="course answers"
							api={api.core.course.reviewAnswers.queryOptions()}
							empty={() => (
								<Empty>
									<EmptyHeader>
										<EmptyMedia variant="icon">
											<CircleAlertIcon />
										</EmptyMedia>
										<EmptyTitle>No course answers yet</EmptyTitle>
										<EmptyDescription>
											Submitted course quiz answers will appear here for review.
										</EmptyDescription>
									</EmptyHeader>
								</Empty>
							)}
						>
							{(answers) => (
								<CourseAnswerList
									answers={
										pendingOnly
											? answers.filter((a) => a.status === "pending")
											: answers
									}
								/>
							)}
						</LoadQuery>
					</TabsContent>
				</FramePanel>
			</Frame>
		</Tabs>
	);
}
