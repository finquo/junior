"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { PhoneInput } from "design/reui/phone-input";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "design/ui/field";
import { Input } from "design/ui/input";
import { Spinner } from "design/ui/spinner";
import { toast } from "design/ui/toast";
import { useState } from "react";
import { PhoneNumberZod } from "utils";
import { z } from "zod";
import { api } from "@/hooks/api";
import { authClient, useAuth } from "@/hooks/auth";
import type { GetFormZod } from "@/lib/utils";
import {
	AvatarUpload,
	uploadProfileImage,
} from "../../../_components/avatar-upload";

const aboutSchema = z.object({
	name: z.string().trim().min(1, "Name cannot be empty"),
	phoneNumber: PhoneNumberZod.optional(),
	/** `undefined` keeps the picture, a `File` replaces it, `null` removes it. */
	avatar: z.instanceof(File).nullable().optional(),
});

type AboutValues = z.infer<typeof aboutSchema>;

const fieldErrors = (errors: unknown[]) =>
	errors
		.map((err) =>
			typeof err === "string"
				? { message: err }
				: (err as { message?: string }),
		)
		.filter((err) => err?.message);

export function AboutForm() {
	const { data: user, refetch } = useAuth<true>();
	const [resetKey, setResetKey] = useState(0);

	const { mutateAsync: updatePhoneNumber } = useMutation(
		api.common.updatePhoneNumber.mutationOptions(),
	);

	const { mutateAsync: updateUser, isPending } = useMutation({
		mutationKey: ["update-profile"],
		mutationFn: async (value: AboutValues) => {
			if (value.avatar) await uploadProfileImage(value.avatar);

			const { error } = await authClient.updateUser({
				name: value.name.trim(),
				image: value.avatar === null ? null : undefined,
			});
			if (error) throw error;

			if (value.phoneNumber !== (user.phoneNumber ?? undefined)) {
				await updatePhoneNumber({ phoneNumber: value.phoneNumber ?? null });
			}
		},
		onSuccess: () => {
			refetch();
			toast.add({ title: "Saved!", type: "success" });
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
			name: user.name,
			phoneNumber: user.phoneNumber ?? undefined,
			avatar: undefined,
		} as AboutValues,
		validators: {
			onChange: aboutSchema as GetFormZod<typeof aboutSchema>,
		},
		onSubmit: async ({ value }) => {
			await updateUser(value);
			form.reset({ ...value, avatar: undefined });
			setResetKey((key) => key + 1);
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
					<CardTitle>About You</CardTitle>
					<CardDescription>Your photo, name and phone number</CardDescription>
				</CardHeader>
				<CardContent>
					<FieldGroup>
						<form.Field
							name="avatar"
							children={(field) => (
								<Field>
									<AvatarUpload
										key={resetKey}
										defaultAvatar={user.image ?? undefined}
										onFileChange={(_, file) => field.handleChange(file)}
									/>
								</Field>
							)}
						/>

						<form.Field
							name="name"
							children={(field) => {
								const isInvalid =
									field.state.meta.isTouched && !field.state.meta.isValid;
								return (
									<Field data-invalid={isInvalid}>
										<FieldLabel htmlFor={field.name}>Name</FieldLabel>
										<Input
											id={field.name}
											name={field.name}
											placeholder="Your name"
											value={field.state.value}
											onBlur={field.handleBlur}
											onChange={(e) => field.handleChange(e.target.value)}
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

						<Field>
							<FieldLabel htmlFor="email">Email</FieldLabel>
							<Input id="email" value={user.email} disabled />
							<FieldDescription>
								Ask a grown-up or your scheduler to change this.
							</FieldDescription>
						</Field>

						<form.Field
							name="phoneNumber"
							children={(field) => {
								const isInvalid =
									field.state.meta.isTouched && !field.state.meta.isValid;
								return (
									<Field data-invalid={isInvalid}>
										<FieldLabel htmlFor={field.name}>Phone Number</FieldLabel>
										<PhoneInput
											id={field.name}
											name={field.name}
											defaultCountry="IN"
											placeholder="Enter phone number"
											value={field.state.value ?? ""}
											onBlur={field.handleBlur}
											onChange={(val) => field.handleChange(val || undefined)}
											aria-invalid={isInvalid}
											disabled={isPending}
										/>
										<FieldDescription>
											Start with your country code, like +91.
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
					</FieldGroup>
				</CardContent>

				<form.Subscribe
					selector={(state) => [state.canSubmit, state.isDirty]}
					children={([canSubmit, isDirty]) => (
						<CardFooter className="justify-end gap-2">
							<Button
								type="button"
								variant="amber"
								onClick={() => {
									form.reset();
									setResetKey((key) => key + 1);
								}}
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
