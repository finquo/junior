"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { SelectStudentSchema } from "backend/db";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "design/ui/field";
import { Input } from "design/ui/input";
import { toast } from "design/ui/toast";
import { z } from "zod";
import { api, refetchAPIs } from "@/hooks/api";
import { authClient, useAuth } from "@/hooks/auth";
import type { API_Returns } from "@/lib/api";
import type { GetFormZod } from "@/lib/utils";
import {
	AvatarUpload,
	uploadProfileImage,
} from "../../_components/avatar-upload";

type StudentData = NonNullable<API_Returns["student"]["get"]>;

const nameSchema = SelectStudentSchema.pick({ age: true }).extend({
	name: z.string().trim().min(1, "Name cannot be empty"),
	/** Newly picked picture; `null` keeps the current one. */
	avatar: z.instanceof(File).nullable(),
});

type NameValues = z.infer<typeof nameSchema>;

/** Step 1. Submitted by the button below the tabs through `form={id}`. */
export function NameForm({
	id,
	student,
	onDone,
}: {
	id: string;
	student: StudentData;
	onDone: () => void;
}) {
	const { data: user, refetch } = useAuth();

	const { mutateAsync: updateStudent } = useMutation(
		api.student.update.mutationOptions(),
	);

	// Name lives on the auth user, age on the student row, picture in the bucket.
	const { mutateAsync, isPending } = useMutation({
		mutationKey: ["onboarding", "name"],
		mutationFn: async (value: NameValues) => {
			if (value.avatar) await uploadProfileImage(value.avatar);

			const name = value.name.trim();
			if (name !== user?.name) {
				const { error } = await authClient.updateUser({ name });
				if (error) throw error;
			}

			if (value.age !== student.age) {
				await updateStudent({ age: value.age });
			}
		},
		onSuccess: () => {
			refetch();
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
	});

	const form = useForm({
		defaultValues: {
			name: user?.name ?? undefined,
			age: student.age ?? null,
			avatar: null,
		} as NameValues,
		validators: {
			onSubmit: nameSchema as GetFormZod<typeof nameSchema>,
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
					<CardTitle>Tell us about you</CardTitle>
					<CardDescription>
						Add a picture, and check your name and age.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<FieldGroup>
						<form.Field
							name="avatar"
							children={(field) => (
								<Field>
									<AvatarUpload
										defaultAvatar={user?.image ?? undefined}
										onFileChange={(_, file) => field.handleChange(file)}
									/>
								</Field>
							)}
						/>

						<form.Field
							name="name"
							children={(field) => {
								const isInvalid = !field.state.meta.isValid;
								return (
									<Field data-invalid={isInvalid}>
										<FieldLabel htmlFor={field.name}>Name</FieldLabel>
										<Input
											id={field.name}
											name={field.name}
											placeholder="Your name"
											value={field.state.value ?? ""}
											onBlur={field.handleBlur}
											onChange={(e) => field.handleChange(e.target.value)}
											aria-invalid={isInvalid}
											disabled={isPending}
										/>
										{isInvalid && (
											<FieldError
												errors={field.state.meta.errors.map((err) => ({
													message: err?.message,
												}))}
											/>
										)}
									</Field>
								);
							}}
						/>

						<form.Field
							name="age"
							children={(field) => {
								const isInvalid = !field.state.meta.isValid;
								return (
									<Field data-invalid={isInvalid}>
										<FieldLabel htmlFor={field.name}>Age</FieldLabel>
										<Input
											id={field.name}
											name={field.name}
											type="number"
											placeholder="Your age"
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
												errors={field.state.meta.errors.map((err) => ({
													message: err?.message,
												}))}
											/>
										)}
									</Field>
								);
							}}
						/>
					</FieldGroup>
				</CardContent>
			</Card>
		</form>
	);
}
