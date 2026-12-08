"use client";

import { TrashIcon } from "lucide-react";
import type React from "react";
import { sileo as toast } from "sileo";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { api, refetchAPIs } from "@/hooks/api";
import { MutationButton } from "@/hooks/button";

export function DeleteLessonDialog({
	lesson,
	onDeleted,
	children,
}: {
	lesson: { id: string; name: string };
	onDeleted?: () => void;
	children: React.ReactElement;
}) {
	return (
		<AlertDialog>
			<AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Delete {lesson.name}?</AlertDialogTitle>
					<AlertDialogDescription>
						Every slot booked for this lesson, including completed ones, and its
						quiz answers will be deleted too. This cannot be undone.
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel>Cancel</AlertDialogCancel>
					<MutationButton
						api={api.core.lesson.delete.mutationOptions({
							onSuccess: () => {
								refetchAPIs([api.core.lesson.list.queryKey()]);
								toast.success({ title: "Lesson deleted" });
								onDeleted?.();
							},
						})}
						mutate={(mutate) => (
							<AlertDialogAction
								variant="destructive"
								onClick={() => mutate({ id: lesson.id })}
							>
								<TrashIcon />
								Delete
							</AlertDialogAction>
						)}
						isPending={
							<AlertDialogAction variant="destructive">
								<TrashIcon />
								Deleting
							</AlertDialogAction>
						}
					/>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
