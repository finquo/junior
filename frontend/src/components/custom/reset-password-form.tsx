"use client";

import { useForm } from "@tanstack/react-form";
import { generateDefaultPassword } from "backend/auth";
import { WandSparklesIcon } from "lucide-react";
import { z } from "zod";
import {
	AlertDialogCancel,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from "@/components/ui/input-group";
import type { GetFormZod } from "@/lib/utils";

const resetPasswordSchema = z.object({
	password: z.string().min(8, "Password must be at least 8 characters"),
});

export function ResetPasswordForm({
	mutate,
	userName,
	email,
	phoneNumber,
}: {
	mutate: (newPassword: string) => void;
	userName: string;
	email?: string | null;
	phoneNumber?: string | null;
}) {
	const form = useForm({
		defaultValues: {} as z.infer<typeof resetPasswordSchema>,
		validators: {
			onSubmit: resetPasswordSchema as GetFormZod<typeof resetPasswordSchema>,
		},
		onSubmit: ({ value }) => {
			mutate(value.password);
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
			<AlertDialogHeader>
				<AlertDialogTitle>Reset password for {userName}?</AlertDialogTitle>
				<AlertDialogDescription>
					Enter a new password for this user (at least 8 characters).
				</AlertDialogDescription>
			</AlertDialogHeader>
			<FieldGroup>
				<form.Field
					name="password"
					children={(field) => {
						const isInvalid =
							field.state.meta.isTouched && !field.state.meta.isValid;

						return (
							<Field>
								<FieldLabel htmlFor="reset-password">New password</FieldLabel>
								<InputGroup>
									<InputGroupInput
										id="reset-password"
										placeholder="Enter new password"
										value={field.state.value ?? ""}
										onBlur={field.handleBlur}
										onChange={(e) => field.handleChange(e.target.value)}
										aria-invalid={isInvalid}
									/>
									<InputGroupAddon align="inline-end">
										<InputGroupButton
											type="button"
											size="xs"
											onClick={() =>
												field.handleChange(
													generateDefaultPassword({
														name: userName,
														email,
														number: phoneNumber,
													}),
												)
											}
										>
											<WandSparklesIcon />
											Generate
										</InputGroupButton>
									</InputGroupAddon>
								</InputGroup>
								{isInvalid && (
									<FieldError
										errors={field.state.meta.errors.map((err) =>
											typeof err === "string" ? { message: err } : err,
										)}
									/>
								)}
							</Field>
						);
					}}
				/>
			</FieldGroup>
			<AlertDialogFooter>
				<AlertDialogCancel>Cancel</AlertDialogCancel>
				<Button type="submit">Reset</Button>
			</AlertDialogFooter>
		</form>
	);
}
