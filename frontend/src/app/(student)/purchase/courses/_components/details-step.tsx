"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { buyerZod } from "backend/config";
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
import type { z } from "zod";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import type { GetFormZod } from "@/lib/utils";

export type Buyer = z.infer<typeof buyerZod>;
export type Check = API_Returns["course"]["check"];

/** Step 2. Asks the server whether this phone or email already has an account. */
export function DetailsStep({
	ids,
	buyer,
	onBack,
	onDone,
}: {
	ids: string[];
	buyer?: Buyer;
	onBack: () => void;
	onDone: (buyer: Buyer, check: Check) => void;
}) {
	const { mutateAsync, isPending } = useMutation(
		api.course.check.mutationOptions({
			onError: (error) => {
				toast.add({
					title: error.message || "Couldn't check your details",
					type: "error",
				});
			},
		}),
	);

	const form = useForm({
		defaultValues: {
			name: buyer?.name,
			email: buyer?.email,
			phoneNumber: buyer?.phoneNumber,
		} as Buyer,
		validators: {
			onSubmit: buyerZod as GetFormZod<typeof buyerZod>,
		},
		onSubmit: async ({ value }) => {
			const parsed = buyerZod.parse(value);
			const check = await mutateAsync({
				ids,
				email: parsed.email,
				phoneNumber: parsed.phoneNumber,
			});

			onDone(parsed, check);
		},
	});

	return (
		<form
			noValidate
			onSubmit={(e) => {
				e.preventDefault();
				e.stopPropagation();
				form.handleSubmit();
			}}
		>
			<Card>
				<CardHeader>
					<CardTitle>Your details</CardTitle>
					<CardDescription>
						We create your account from these and send the login on WhatsApp.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<FieldGroup>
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
											autoComplete="name"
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
							name="email"
							children={(field) => {
								const isInvalid = !field.state.meta.isValid;
								return (
									<Field data-invalid={isInvalid}>
										<FieldLabel htmlFor={field.name}>Email</FieldLabel>
										<Input
											id={field.name}
											name={field.name}
											type="email"
											autoComplete="email"
											placeholder="you@example.com"
											value={field.state.value ?? ""}
											onBlur={field.handleBlur}
											onChange={(e) =>
												field.handleChange(e.target.value.toLowerCase())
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

						<form.Field
							name="phoneNumber"
							children={(field) => {
								const isInvalid = !field.state.meta.isValid;
								return (
									<Field data-invalid={isInvalid}>
										<FieldLabel htmlFor={field.name}>
											WhatsApp number
										</FieldLabel>
										<Input
											id={field.name}
											name={field.name}
											type="tel"
											autoComplete="tel"
											placeholder="9876543210"
											value={field.state.value ?? ""}
											onBlur={field.handleBlur}
											onChange={(e) => field.handleChange(e.target.value)}
											aria-invalid={isInvalid}
											disabled={isPending}
										/>
										<FieldDescription>
											Outside India? Start with your country code.
										</FieldDescription>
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
				<CardFooter className="justify-between gap-3">
					<Button
						type="button"
						variant="neutral"
						disabled={isPending}
						onClick={onBack}
					>
						Back
					</Button>
					<Button type="submit" disabled={isPending}>
						{isPending && <Spinner />}
						Continue
					</Button>
				</CardFooter>
			</Card>
		</form>
	);
}
