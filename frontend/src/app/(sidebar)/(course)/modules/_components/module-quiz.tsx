"use client";

import { useMutation } from "@tanstack/react-query";
import type { Quiz } from "backend/config";
import { GripIcon, PenIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { sileo as toast } from "sileo";
import { QuizQuestionList } from "@/components/custom/quiz";
import { QuizDialog } from "@/components/custom/quiz-dialog";
import { QuizOrderDialog } from "@/components/custom/quiz-order-dialog";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { api, refetchAPIs } from "@/hooks/api";
import { RenderWhenRole, useHasRole } from "@/hooks/role";

function DeleteQuizButton({
	moduleId,
	quizId,
}: {
	moduleId: string;
	quizId: string;
}) {
	const { mutate, isPending } = useMutation(
		api.core.module.quizDelete.mutationOptions({
			onSuccess: () => {
				refetchAPIs([
					api.core.module.get.queryKey({ input: { id: moduleId } }),
				]);
				toast.success({ title: "Quiz question deleted" });
			},
		}),
	);

	return (
		<Button
			variant="destructive"
			size="sm"
			onClick={() => mutate({ moduleId, quizId })}
			disabled={isPending}
		>
			{isPending ? <Spinner /> : <Trash2Icon />}
			Delete
		</Button>
	);
}

export function ModuleQuizTab({
	moduleId,
	quiz,
}: {
	moduleId: string;
	quiz: Quiz[];
}) {
	const canEdit = useHasRole(["admin", "scheduler"]);
	const invalidate = () =>
		refetchAPIs([api.core.module.get.queryKey({ input: { id: moduleId } })]);

	const create = useMutation(
		api.core.module.quizCreate.mutationOptions({
			onSuccess: () => {
				invalidate();
				toast.success({ title: "Quiz question added" });
			},
		}),
	);
	const update = useMutation(
		api.core.module.quizUpdate.mutationOptions({
			onSuccess: () => {
				invalidate();
				toast.success({ title: "Quiz question updated" });
			},
		}),
	);
	const reorder = useMutation(
		api.core.module.quizReorder.mutationOptions({
			onSuccess: () => {
				invalidate();
				toast.success({ title: "Quiz order updated" });
			},
			onError: (error) =>
				toast.error({ title: error.message || "Failed to update quiz order" }),
		}),
	);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Quiz</CardTitle>
				<CardDescription>
					Questions attached to this module. Students see them after finishing
					the module.
				</CardDescription>
				<CardAction>
					<RenderWhenRole role={["admin", "scheduler"]}>
						<ButtonGroup>
							<QuizDialog
								onSubmit={(question) =>
									create.mutateAsync({ moduleId, quiz: question })
								}
							>
								<Button disabled={create.isPending}>
									{create.isPending ? <Spinner /> : <PlusIcon />}
									Add Quiz
								</Button>
							</QuizDialog>
							<QuizOrderDialog
								quiz={quiz}
								isSaving={reorder.isPending}
								onSave={(quizIds) => reorder.mutateAsync({ moduleId, quizIds })}
							>
								<Button
									variant="outline"
									disabled={quiz.length === 0 || reorder.isPending}
								>
									<GripIcon />
									Sort Quiz
								</Button>
							</QuizOrderDialog>
						</ButtonGroup>
					</RenderWhenRole>
				</CardAction>
			</CardHeader>
			<CardContent>
				<QuizQuestionList
					quiz={quiz}
					expanded={canEdit}
					actions={(question) => (
						<RenderWhenRole role={["admin", "scheduler"]}>
							<ButtonGroup>
								<QuizDialog
									quiz={question}
									onSubmit={(next) =>
										update.mutateAsync({ moduleId, quiz: next })
									}
								>
									<Button variant="outline" size="sm">
										<PenIcon />
										Edit
									</Button>
								</QuizDialog>
								<DeleteQuizButton moduleId={moduleId} quizId={question.id} />
							</ButtonGroup>
						</RenderWhenRole>
					)}
				/>
			</CardContent>
		</Card>
	);
}
