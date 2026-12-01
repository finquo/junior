"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { GraduationCapIcon, Trash2Icon } from "lucide-react";
import { sileo as toast } from "sileo";
import { z } from "zod";
import { ProgramLink } from "@/components/program";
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
import { Button } from "@/components/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import { FieldGroup } from "@/components/ui/field";
import { Item, ItemContent, ItemTitle } from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import type { GetFormZod } from "@/lib/utils";
import { ProgramSelector } from "./selector";

type StudentData = NonNullable<API_Returns["core"]["student"]["get"]>;

const programFormSchema = z.object({
	program: z.string().min(1, "Select a program"),
});

export function StudentProgram({ student }: { student: StudentData }) {
	const invalidate = () =>
		refetchAPIs([
			api.core.student.get.queryKey({ input: { id: student.id } }),
			api.core.student.getCurriculum.queryKey({ input: { id: student.id } }),
		]);

	const assign = useMutation(
		api.core.student.assignProgram.mutationOptions({
			onSuccess: () => {
				invalidate();
				form.reset();
				toast.success({ title: "Program assigned" });
			},
			onError: (error) => {
				toast.error({ title: error.message || "Could not assign program" });
			},
		}),
	);
	const remove = useMutation(
		api.core.student.update.mutationOptions({
			onSuccess: () => {
				invalidate();
				toast.success({ title: "Program removed" });
			},
			onError: (error) => {
				toast.error({ title: error.message || "Could not remove program" });
			},
		}),
	);

	const form = useForm({
		defaultValues: {} as z.infer<typeof programFormSchema>,
		validators: {
			onSubmit: programFormSchema as GetFormZod<typeof programFormSchema>,
		},
		onSubmit: async ({ value }) => {
			await assign.mutateAsync({
				id: student.id,
				program: value.program,
			});
		},
	});

	return (
		<>
			<Card size="sm">
				<CardHeader>
					<CardTitle>Assigned program</CardTitle>
					<CardDescription>
						The program defines this student's lessons and fee.
					</CardDescription>
					{student.program && (
						<CardAction>
							<AlertDialog>
								<AlertDialogTrigger asChild>
									<Button
										variant="outline"
										size="sm"
										disabled={remove.isPending}
									>
										{remove.isPending ? <Spinner /> : <Trash2Icon />}
										Remove
									</Button>
								</AlertDialogTrigger>
								<AlertDialogContent>
									<AlertDialogHeader>
										<AlertDialogTitle>Remove program?</AlertDialogTitle>
										<AlertDialogDescription>
											This removes{" "}
											{student.programInfo?.name ?? "the assigned program"} from
											this student. The current fee stays unchanged.
										</AlertDialogDescription>
									</AlertDialogHeader>
									<AlertDialogFooter>
										<AlertDialogCancel>Cancel</AlertDialogCancel>
										<AlertDialogAction
											variant="destructive"
											disabled={remove.isPending}
											onClick={() =>
												remove.mutate({ id: student.id, program: null })
											}
										>
											{remove.isPending ? <Spinner /> : <Trash2Icon />}
											Remove
										</AlertDialogAction>
									</AlertDialogFooter>
								</AlertDialogContent>
							</AlertDialog>
						</CardAction>
					)}
				</CardHeader>
				<CardContent>
					{student.program ? (
						<Item variant="outline">
							<ItemContent>
								<ItemTitle>Program</ItemTitle>
								<ProgramLink
									id={student.program}
									name={student.programInfo?.name}
								/>
							</ItemContent>
						</Item>
					) : (
						<Empty>
							<EmptyHeader>
								<EmptyMedia variant="icon">
									<GraduationCapIcon />
								</EmptyMedia>
								<EmptyTitle>No program assigned</EmptyTitle>
								<EmptyDescription>
									Assign a program using the form below.
								</EmptyDescription>
							</EmptyHeader>
						</Empty>
					)}
				</CardContent>
			</Card>

			<Card size="sm">
				<CardHeader>
					<CardTitle>Assign a program</CardTitle>
					<CardDescription>
						Assigning a program updates the student's lessons and default fee.
					</CardDescription>
				</CardHeader>
				<form
					onSubmit={(event) => {
						event.preventDefault();
						event.stopPropagation();
						form.handleSubmit();
					}}
				>
					<CardContent>
						<FieldGroup>
							<form.Field
								name="program"
								children={(field) => (
									<ProgramSelector
										id={field.name}
										value={field.state.value}
										onValueChange={field.handleChange}
										disabled={assign.isPending}
									/>
								)}
							/>
						</FieldGroup>
					</CardContent>
					<CardFooter>
						<form.Subscribe
							selector={(state) => [state.canSubmit, state.isDirty]}
						>
							{([canSubmit, isDirty]) => (
								<Button
									type="submit"
									disabled={!canSubmit || !isDirty || assign.isPending}
								>
									{assign.isPending ? <Spinner /> : null}
									{student.program ? "Change Program" : "Assign Program"}
								</Button>
							)}
						</form.Subscribe>
					</CardFooter>
				</form>
			</Card>
		</>
	);
}
