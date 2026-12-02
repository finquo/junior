"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { CheckIcon, ListChecksIcon } from "lucide-react";
import { sileo as toast } from "sileo";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
	Attachment,
	AttachmentAction,
	AttachmentActions,
	AttachmentContent,
	AttachmentDescription,
	AttachmentMedia,
	AttachmentTitle,
	AttachmentTrigger,
} from "@/components/ui/attachment";
import { Badge } from "@/components/ui/badge";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { api, refetchAPIs } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";
import type { API_Returns } from "@/lib/api";
import { QuizAnswerForm } from "./quiz";

type QuizQuestion =
	API_Returns["student"]["getCourseVideoGroups"][number]["quiz"][number];

function ModuleQuizForm({
	moduleId,
	questions,
}: {
	moduleId: string;
	questions: QuizQuestion[];
}) {
	const submit = useMutation(
		api.core.module.quizSubmit.mutationOptions({
			onSuccess: () => {
				void refetchAPIs([
					api.core.module.quizAnswers.queryKey({ input: { moduleId } }),
				]);
				toast.success({ title: "Answers submitted" });
			},
			onError: (error) =>
				toast.error({
					title: "Could not submit answers",
					description: error.message,
				}),
		}),
	);

	return (
		<QuizAnswerForm
			questions={questions}
			onSubmit={(answers) => submit.mutateAsync({ moduleId, answers })}
		/>
	);
}

function ModuleQuizDialog({
	moduleId,
	quiz,
	children,
}: {
	moduleId: string;
	quiz: QuizQuestion[];
	children: React.ReactElement;
}) {
	return (
		<Dialog>
			<DialogTrigger asChild>{children}</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Module Quiz</DialogTitle>
					<DialogDescription>
						Answer the questions for this module.
					</DialogDescription>
				</DialogHeader>
				<LoadQuery
					label="Quiz answers"
					api={api.core.module.quizAnswers.queryOptions({
						input: { moduleId },
					})}
					empty={() => <ModuleQuizForm moduleId={moduleId} questions={quiz} />}
				>
					{() => (
						<Alert>
							<AlertTitle>
								Submitted <Badge variant="success">Saved</Badge>
							</AlertTitle>
							<AlertDescription>
								Mentor will check your anwsers soon
							</AlertDescription>
						</Alert>
					)}
				</LoadQuery>
			</DialogContent>
		</Dialog>
	);
}

export function ModuleQuizItem({
	moduleId,
	quiz,
}: {
	moduleId: string;
	quiz: QuizQuestion[];
}) {
	// Same key as the dialog, so submitting there flips this item to done.
	const { data: answers = [] } = useQuery(
		api.core.module.quizAnswers.queryOptions({ input: { moduleId } }),
	);
	const isDone = answers.length > 0;
	const title = isDone ? "Quiz done!" : "Module quiz";
	const description = isDone
		? "Your mentor will check your answers soon."
		: `Answer ${quiz.length} questions to show what you learned.`;

	return (
		<Attachment
			size={"lg"}
			className={
				isDone
					? "w-full border-2 border-primary"
					: "w-full border-2 border-dashed"
			}
			orientation={"horizontal"}
		>
			<AttachmentMedia>
				<ListChecksIcon />
			</AttachmentMedia>
			<AttachmentContent className="flex flex-col">
				<AttachmentTitle>{title}</AttachmentTitle>
				<AttachmentDescription>{description}</AttachmentDescription>
			</AttachmentContent>
			{isDone && (
				<AttachmentActions>
					<AttachmentAction aria-label="Quiz done">
						<CheckIcon />
					</AttachmentAction>
				</AttachmentActions>
			)}
			<ModuleQuizDialog moduleId={moduleId} quiz={quiz}>
				<AttachmentTrigger aria-label="Open module quiz" />
			</ModuleQuizDialog>
		</Attachment>
	);
}
