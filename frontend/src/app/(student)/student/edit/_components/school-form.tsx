"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { type Schooling, schoolingZod } from "backend/config";
import { SelectStudentSchema } from "backend/db";
import { sileo as toast } from "sileo";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import type { GetFormZod } from "@/lib/utils";
import { snakeToTitleCase } from "@/lib/utils";

type StudentData = NonNullable<API_Returns["student"]["get"]>;

const schoolSchema = SelectStudentSchema.pick({
	age: true,
	grade: true,
	schooling: true,
});

type SchoolValues = z.infer<typeof schoolSchema>;

const fieldErrors = (errors: unknown[]) =>
	errors
		.map((err) =>
			typeof err === "string"
				? { message: err }
				: (err as { message?: string }),
		)
		.filter((err) => err?.message);

const schoolingOptions = schoolingZod.options.map((school) => ({
	value: school,
	label: snakeToTitleCase(school) ?? school,
}));

export function SchoolForm({ student }: { student: StudentData }) {
	const { mutateAsync, isPending } = useMutation(
		api.student.update.mutationOptions({
			onSuccess: () => {
				refetchAPIs([
					api.student.get.queryKey(),
					api.core.self.student.queryKey(),
				]);
				toast.success({ title: "Saved!" });
			},
			onError: (error) => {
				toast.error({ title: error.message || "Couldn't save that" });
			},
		}),
	);

	const form = useForm({
		defaultValues: {
			age: student.age ?? null,
			grade: student.grade ?? null,
			schooling: student.schooling ?? null,
		} as SchoolValues,
		validators: {
			onSubmit: schoolSchema as GetFormZod<typeof schoolSchema>,
		},
		onSubmit: async ({ value }) => {
			await mutateAsync(value);
			form.reset(value);
		},
	});

	return (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				e.stopPropagation();
				form.handleSubmit();
			}}
		>
			<Card>
				<CardHeader>
					<CardTitle>School</CardTitle>
					<CardDescription>How old you are and where you study</CardDescription>
				</CardHeader>
				<CardContent>
					<FieldGroup>
						<form.Field
							name="age"
							children={(field) => {
								const isInvalid =
									field.state.meta.isTouched && !field.state.meta.isValid;
								return (
									<Field data-invalid={isInvalid}>
										<FieldLabel htmlFor={field.name}>Age</FieldLabel>
										<Input
											id={field.name}
											name={field.name}
											type="number"
											value={field.state.value ?? ""}
											onBlur={field.handleBlur}
											onChange={(e) =>
												field.handleChange(
													e.target.value === "" ? null : Number(e.target.value),
												)
											}
											aria-invalid={isInvalid}
											disabled={isPending}
										/>
										{isInvalid && (
											<FieldError
												errors={fieldErrors(field.state.meta.errors)}
											/>
										)}
									</Field>
								);
							}}
						/>

						<form.Field
							name="grade"
							children={(field) => {
								const isInvalid =
									field.state.meta.isTouched && !field.state.meta.isValid;
								return (
									<Field data-invalid={isInvalid}>
										<FieldLabel htmlFor={field.name}>Grade</FieldLabel>
										<Input
											id={field.name}
											name={field.name}
											type="number"
											value={field.state.value ?? ""}
											onBlur={field.handleBlur}
											onChange={(e) =>
												field.handleChange(
													e.target.value === "" ? null : Number(e.target.value),
												)
											}
											aria-invalid={isInvalid}
											disabled={isPending}
										/>
										<FieldDescription>
											The class you are in now
										</FieldDescription>
										{isInvalid && (
											<FieldError
												errors={fieldErrors(field.state.meta.errors)}
											/>
										)}
									</Field>
								);
							}}
						/>

						<form.Field
							name="schooling"
							children={(field) => {
								const isInvalid =
									field.state.meta.isTouched && !field.state.meta.isValid;
								return (
									<Field data-invalid={isInvalid}>
										<FieldLabel htmlFor={field.name}>School Board</FieldLabel>
										<Select
											value={field.state.value ?? ""}
											disabled={isPending}
											onValueChange={(val) =>
												field.handleChange((val as Schooling) || null)
											}
										>
											<SelectTrigger id={field.name} className="w-full">
												<SelectValue placeholder="Pick your board" />
											</SelectTrigger>
											<SelectContent>
												<SelectGroup>
													{schoolingOptions.map((option) => (
														<SelectItem key={option.value} value={option.value}>
															{option.label}
														</SelectItem>
													))}
												</SelectGroup>
											</SelectContent>
										</Select>
										{isInvalid && (
											<FieldError
												errors={fieldErrors(field.state.meta.errors)}
											/>
										)}
									</Field>
								);
							}}
						/>
					</FieldGroup>
				</CardContent>

				<form.Subscribe
					selector={(state) => [state.canSubmit, state.isDirty]}
					children={([canSubmit, isDirty]) => (
						<CardFooter className="justify-end">
							<Button
								type="button"
								variant="outline"
								onClick={() => form.reset()}
								disabled={!isDirty || isPending}
							>
								Reset
							</Button>
							<Button
								type="submit"
								disabled={!isDirty || isPending || !canSubmit}
							>
								{isPending && <Spinner />}
								Save
							</Button>
						</CardFooter>
					)}
				/>
			</Card>
		</form>
	);
}
