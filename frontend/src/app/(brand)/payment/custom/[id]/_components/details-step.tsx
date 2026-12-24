"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { buyerZod } from "backend/config";
import { PhoneInput } from "design/brand/custom/phone-input";
import { Alert, AlertDescription, AlertTitle } from "design/brand/ui/alert";
import { Button } from "design/brand/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/brand/ui/card";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "design/brand/ui/field";
import { Input } from "design/brand/ui/input";
import { toast } from "design/ui/toast";
import { Loader2Icon } from "lucide-react";
import { parseAsString, useQueryState } from "nuqs";
import type { z } from "zod";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { stepParser } from "./query";

/** Step 1. Saved details are read-only; only the empty ones can be filled in. */
export function DetailsStep({
	payment,
}: {
	payment: API_Returns["customPayment"]["get"];
}) {
	const [, setStep] = useQueryState("step", stepParser);
	const [name, setName] = useQueryState("name", parseAsString.withDefault(""));
	const [email, setEmail] = useQueryState(
		"email",
		parseAsString.withDefault(""),
	);
	const [phoneNumber, setPhoneNumber] = useQueryState(
		"phone",
		parseAsString.withDefault(""),
	);

	const { mutateAsync, isPending, data } = useMutation(
		api.customPayment.check.mutationOptions({
			onError: (error) => {
				toast.add({
					title: error.message || "Couldn't check your details",
					type: "error",
				});
			},
		}),
	);

	const staff = data?.staff;

	const form = useForm({
		defaultValues: {
			name: payment.name ?? (name || undefined),
			email: payment.email ?? (email || undefined),
			phoneNumber: payment.phoneNumber ?? (phoneNumber || undefined),
		} as z.infer<ReturnType<typeof buyerZod.partial>>,
		onSubmit: async ({ value }) => {
			const check = await mutateAsync({
				id: payment.id,
				email: value.email,
				phoneNumber: value.phoneNumber,
			});

			if (check.staff) return;

			await Promise.all([
				setName(value.name ?? ""),
				setEmail(value.email ?? ""),
				setPhoneNumber(value.phoneNumber ?? ""),
				setStep("items"),
			]);
		},
	});

	return (
		<form
			noValidate
			onSubmit={(event) => {
				event.preventDefault();
				event.stopPropagation();
				form.handleSubmit();
			}}
		>
			<Card>
				<CardHeader>
					<CardTitle>Your details</CardTitle>
					<CardDescription>
						Details already filled for you can't be changed. Nothing is saved
						until you pay.
					</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col gap-4">
					{staff && (
						<Alert variant="destructive">
							<AlertTitle>This is a staff account</AlertTitle>
							<AlertDescription>
								{staff === "both"
									? "This email and phone number belong to a staff account. Use different ones."
									: staff === "phone"
										? "This phone number belongs to a staff account. Use a different one."
										: "This email belongs to a staff account. Use a different one."}
							</AlertDescription>
						</Alert>
					)}
					<FieldGroup>
						<form.Field
							name="name"
							validators={{
								onSubmit: payment.name ? undefined : buyerZod.shape.name,
							}}
							children={(field) => {
								const isInvalid = !field.state.meta.isValid;
								return (
									<Field data-invalid={isInvalid}>
										<FieldLabel htmlFor={field.name}>Name</FieldLabel>
										<Input
											id={field.name}
											autoComplete="name"
											value={field.state.value ?? ""}
											disabled={!!payment.name}
											onBlur={field.handleBlur}
											onChange={(event) =>
												field.handleChange(event.target.value || undefined)
											}
											aria-invalid={isInvalid}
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
							validators={{
								onSubmit: payment.email ? undefined : buyerZod.shape.email,
							}}
							children={(field) => {
								const isInvalid = !field.state.meta.isValid;
								return (
									<Field data-invalid={isInvalid}>
										<FieldLabel htmlFor={field.name}>Email</FieldLabel>
										<Input
											id={field.name}
											type="email"
											autoComplete="email"
											value={field.state.value ?? ""}
											disabled={!!payment.email}
											onBlur={field.handleBlur}
											onChange={(event) =>
												field.handleChange(
													event.target.value.toLowerCase() || undefined,
												)
											}
											aria-invalid={isInvalid}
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
							validators={{
								onSubmit: payment.phoneNumber
									? undefined
									: buyerZod.shape.phoneNumber,
							}}
							children={(field) => {
								const isInvalid = !field.state.meta.isValid;
								return (
									<Field data-invalid={isInvalid}>
										<FieldLabel htmlFor={field.name}>
											WhatsApp number
										</FieldLabel>
										<PhoneInput
											id={field.name}
											name={field.name}
											international
											defaultCountry="IN"
											placeholder="Enter phone number"
											value={field.state.value}
											disabled={!!payment.phoneNumber}
											onBlur={field.handleBlur}
											onChange={(value) =>
												field.handleChange(value || undefined)
											}
											aria-invalid={isInvalid}
										/>
										<FieldDescription>
											We send the receipt and any login here on WhatsApp.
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
				<CardFooter className="justify-end gap-3">
					<Button type="submit" disabled={isPending}>
						{isPending && <Loader2Icon className="animate-spin" />}
						Continue
					</Button>
				</CardFooter>
			</Card>
		</form>
	);
}
