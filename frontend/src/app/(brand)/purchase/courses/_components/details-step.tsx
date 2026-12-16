"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { buyerZod } from "backend/config";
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
import { PhoneInput } from "design/reui/phone-input";
import { toast } from "design/ui/toast";
import { Loader2Icon } from "lucide-react";
import { parseAsString, useQueryState } from "nuqs";
import type { z } from "zod";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { trackMetaEvent } from "@/lib/meta";
import type { GetFormZod } from "@/lib/utils";
import { idsParser, stepParser } from "./query";

export type Buyer = z.infer<typeof buyerZod>;
export type Check = API_Returns["course"]["check"];

/** Step 2. Asks the server whether this phone or email already has an account. */
export function DetailsStep({ onDone }: { onDone: (check: Check) => void }) {
	const [ids] = useQueryState("ids", idsParser);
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
			name,
			email,
			phoneNumber,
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

			if (!check.staff && check.purchased.length === 0) {
				trackMetaEvent("Lead", {
					customData: ids.length ? { contentIds: ids } : undefined,
					userData: {
						name: parsed.name,
						email: parsed.email,
						phone: parsed.phoneNumber,
					},
				});
			}

			onDone(check);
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
											onChange={(e) => {
												field.handleChange(e.target.value);
												void setName(e.target.value);
											}}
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
											onChange={(e) => {
												const value = e.target.value.toLowerCase();
												field.handleChange(value);
												void setEmail(value);
											}}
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
										<PhoneInput
											id={field.name}
											name={field.name}
											international
											defaultCountry="IN"
											placeholder="Enter phone number"
											className="[&_button]:rounded-l-brand-sm [&_button]:border [&_button]:border-brand-line-2 [&_button]:bg-brand-paper [&_button]:text-brand-ink [&_input]:rounded-r-brand-sm [&_input]:border [&_input]:border-brand-line-2 [&_input]:bg-brand-paper [&_input]:text-brand-ink"
											value={field.state.value || undefined}
											onBlur={field.handleBlur}
											onChange={(value) => {
												const next = value ?? "";
												field.handleChange(next);
												void setPhoneNumber(next);
											}}
											aria-invalid={isInvalid}
											disabled={isPending}
										/>
										<FieldDescription>
											We send the login link here on WhatsApp.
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
						variant="outline"
						disabled={isPending}
						onClick={() => void setStep("items")}
					>
						Back
					</Button>
					<Button type="submit" disabled={isPending}>
						{isPending && <Loader2Icon className="size-4 animate-spin" />}
						Continue
					</Button>
				</CardFooter>
			</Card>
		</form>
	);
}
