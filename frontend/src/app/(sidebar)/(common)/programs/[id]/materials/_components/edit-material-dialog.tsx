"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { ProgramMaterialZod } from "backend/config";
import { CheckIcon } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { sileo as toast } from "sileo";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
	FieldLegend,
	FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { api, refetchAPIs } from "@/hooks/api";
import { FetchLesson } from "@/hooks/lesson";
import type { GetFormZod } from "@/lib/utils";

const editMaterialSchema = ProgramMaterialZod.omit({ id: true });

export function EditProgramMaterialDialog({
	programId,
	lessonIds,
	material,
	children,
}: {
	programId: string;
	lessonIds: string[];
	material: { id: string; name: string; lessons: string[] };
	children: React.ReactElement;
}) {
	const [open, setOpen] = useState(false);

	const updateMaterial = useMutation(
		api.core.program.updateMaterial.mutationOptions({
			onSuccess: () => {
				refetchAPIs([
					api.core.program.materials.queryKey({ input: { id: programId } }),
					api.core.program.get.queryKey({ input: { id: programId } }),
				]);
				setOpen(false);
				toast.success({ title: "Material updated" });
			},
		}),
	);
	const isPending = updateMaterial.isPending;

	const form = useForm({
		defaultValues: {
			name: material.name,
			lessons: material.lessons,
		} as { name: string; lessons: string[] },
		validators: {
			onSubmit: editMaterialSchema as GetFormZod<typeof editMaterialSchema>,
		},
		onSubmit: async ({ value }) => {
			await updateMaterial.mutateAsync({
				id: programId,
				materialId: material.id,
				name: value.name,
				lessons: value.lessons,
			});
		},
	});

	const handleOpenChange = (next: boolean) => {
		setOpen(next);
		if (!next) return;
		form.reset();
	};

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogTrigger asChild>{children}</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Edit Material</DialogTitle>
					<DialogDescription>
						Update the name and lessons of this material. Existing student
						material records keep the lessons they were created with.
					</DialogDescription>
				</DialogHeader>

				<form
					onSubmit={(event) => {
						event.preventDefault();
						event.stopPropagation();
						form.handleSubmit();
					}}
				>
					<FieldGroup>
						<form.Field
							name="name"
							children={(field) => (
								<Field data-invalid={field.state.meta.errors.length > 0}>
									<FieldLabel htmlFor={field.name}>Name</FieldLabel>
									<Input
										id={field.name}
										name={field.name}
										value={field.state.value}
										onBlur={field.handleBlur}
										onChange={(event) => field.handleChange(event.target.value)}
										aria-invalid={field.state.meta.errors.length > 0}
										disabled={isPending}
									/>
									<FieldError errors={field.state.meta.errors} />
								</Field>
							)}
						/>

						<form.Field
							name="lessons"
							children={(field) => (
								<FieldSet>
									<FieldLegend>Lessons</FieldLegend>
									<FieldGroup>
										{lessonIds.map((lessonId) => (
											<Field key={lessonId} orientation="horizontal">
												<Checkbox
													id={lessonId}
													checked={field.state.value.includes(lessonId)}
													onCheckedChange={(checked) =>
														field.handleChange(
															checked
																? [...field.state.value, lessonId]
																: field.state.value.filter(
																		(id) => id !== lessonId,
																	),
														)
													}
													disabled={isPending}
												/>
												<FieldLabel htmlFor={lessonId}>
													<FetchLesson
														id={lessonId}
														isPending={<Skeleton className="h-4 w-24" />}
													>
														{(lesson) => lesson.name}
													</FetchLesson>
												</FieldLabel>
											</Field>
										))}
									</FieldGroup>
									<FieldError errors={field.state.meta.errors} />
								</FieldSet>
							)}
						/>

						<DialogFooter>
							<Button
								type="button"
								variant="outline"
								onClick={() => setOpen(false)}
								disabled={isPending}
							>
								Cancel
							</Button>
							<Button type="submit" disabled={isPending}>
								{isPending ? <Spinner /> : <CheckIcon />}
								Save Material
							</Button>
						</DialogFooter>
					</FieldGroup>
				</form>
			</DialogContent>
		</Dialog>
	);
}
