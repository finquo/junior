"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { type Schooling, schoolingZod } from "backend/config";
import { SelectStudentSchema } from "backend/db";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { Field, FieldGroup, FieldLabel } from "design/ui/field";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "design/ui/select";
import { toast } from "design/ui/toast";
import type { z } from "zod";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import type { GetFormZod } from "@/lib/utils";
import { snakeToTitleCase } from "@/lib/utils";

type StudentData = NonNullable<API_Returns["student"]["get"]>;

const classSchema = SelectStudentSchema.pick({
	grade: true,
	schooling: true,
});

type ClassValues = z.infer<typeof classSchema>;

const gradeOptions = Array.from({ length: 12 }, (_, i) => ({
	value: i + 1,
	label: `Class ${i + 1}`,
}));

const schoolingOptions = schoolingZod.options.map((school) => ({
	value: school,
	label: snakeToTitleCase(school) ?? school,
}));

/** Step 2. Submitted by the button below the tabs through `form={id}`. */
export function ClassForm({
	id,
	student,
	onDone,
}: {
	id: string;
	student: StudentData;
	onDone: () => void;
}) {
	const { mutateAsync, isPending } = useMutation(
		api.student.update.mutationOptions({
			mutationKey: ["onboarding", "class"],
			onSuccess: () => {
				refetchAPIs([
					api.student.get.queryKey(),
					api.core.self.student.queryKey(),
				]);
				onDone();
			},
			onError: (error) => {
				toast.add({
					title: error.message || "Couldn't save that",
					type: "error",
				});
			},
		}),
	);

	const form = useForm({
		defaultValues: {
			grade: student.grade ?? null,
			schooling: student.schooling ?? null,
		} as ClassValues,
		validators: {
			onSubmit: classSchema as GetFormZod<typeof classSchema>,
		},
		onSubmit: async ({ value }) => {
			await mutateAsync(value);
		},
	});

	return (
		<form
			id={id}
			onSubmit={(e) => {
				e.preventDefault();
				e.stopPropagation();
				form.handleSubmit();
			}}
		>
			<Card>
				<CardHeader>
					<CardTitle>Which class are you in?</CardTitle>
					<CardDescription>
						This helps us pick the right lessons for you.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<FieldGroup>
						<form.Field
							name="grade"
							children={(field) => (
								<Field>
									<FieldLabel htmlFor={field.name}>Class</FieldLabel>
									<Select
										items={gradeOptions}
										value={field.state.value}
										disabled={isPending}
										onValueChange={(val) =>
											field.handleChange((val as number | null) ?? null)
										}
									>
										<SelectTrigger id={field.name} className="w-full">
											<SelectValue placeholder="Pick your class" />
										</SelectTrigger>
										<SelectContent>
											<SelectGroup>
												{gradeOptions.map((option) => (
													<SelectItem key={option.value} value={option.value}>
														{option.label}
													</SelectItem>
												))}
											</SelectGroup>
										</SelectContent>
									</Select>
								</Field>
							)}
						/>

						<form.Field
							name="schooling"
							children={(field) => (
								<Field>
									<FieldLabel htmlFor={field.name}>School Board</FieldLabel>
									<Select
										items={schoolingOptions}
										value={field.state.value}
										disabled={isPending}
										onValueChange={(val) =>
											field.handleChange((val as Schooling) || null)
										}
									>
										<SelectTrigger id={field.name} className="w-full">
											<SelectValue
												className={"uppercase"}
												placeholder="Pick your board"
											/>
										</SelectTrigger>
										<SelectContent>
											<SelectGroup>
												{schoolingOptions.map((option) => (
													<SelectItem
														className={"uppercase"}
														key={option.value}
														value={option.value}
													>
														{option.label}
													</SelectItem>
												))}
											</SelectGroup>
										</SelectContent>
									</Select>
								</Field>
							)}
						/>
					</FieldGroup>
				</CardContent>
			</Card>
		</form>
	);
}
