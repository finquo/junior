"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { generateDefaultPassword, roleEnumZod } from "backend/auth";
import { UserPlusIcon, WandSparklesIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { sileo as toast } from "sileo";
import { PhoneNumberZod } from "utils";
import { z } from "zod";
import { PhoneInput } from "@/components/custom/phone-input";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from "@/components/ui/input-group";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { api, queryClient } from "@/hooks/api";
import type { Role } from "@/lib/auth";
import { rolesObject } from "@/lib/role";
import type { GetFormZod } from "@/lib/utils";

// Roles created on their own dedicated pages (teacher, scheduler, student flows).
const EXCLUDED_ROLE_KEYS = ["teacher", "scheduler", "student"];
const selectableRoles = rolesObject.filter(
	(item) => !EXCLUDED_ROLE_KEYS.includes(item.value),
);

const createUserSchema = z.object({
	name: z.string().trim().min(1, "Name is required"),
	username: z.string().optional(),
	email: z.string().trim().email("Please enter a valid email address"),
	phoneNumber: PhoneNumberZod.optional(),
	password: z
		.string()
		.min(6, "Password must be at least 6 characters")
		.optional()
		.or(z.literal("")),
	role: roleEnumZod.default("user"),
});

const toUsername = (str: string) => {
	return str
		.toLowerCase()
		.trim()
		.replace(/\s+/g, ".")
		.replace(/[^a-z0-9.]/g, "");
};

export function CreateUserForm({
	title = "Create New User",
	description = "Add a new user to the system.",
	cancelHref = "/users",
}: {
	title?: string;
	description?: string;
	cancelHref?: string;
}) {
	const router = useRouter();
	const [useFinquoEmail, setUseFinquoEmail] = useState(false);
	const [isUsernameCustom, setIsUsernameCustom] = useState(false);

	const { mutateAsync, isPending } = useMutation(
		api.core.user.createAccount.mutationOptions({
			onSuccess: () => {
				queryClient.invalidateQueries();
				toast.success({ title: "User created successfully" });
				router.push("/users");
			},
			onError: (err) => {
				toast.error({ title: err.message || "Failed to create user" });
			},
		}),
	);

	const form = useForm({
		defaultValues: {
			name: "",
			email: "",
			username: "",
			phoneNumber: undefined,
			password: undefined,
			role: "user" as Role,
		} as z.infer<typeof createUserSchema>,
		validators: {
			onSubmit: createUserSchema as GetFormZod<typeof createUserSchema>,
		},
		onSubmit: async ({ value }) => {
			await mutateAsync({
				name: value.name.trim(),
				email: value.email.trim().toLowerCase(),
				phoneNumber: value.phoneNumber?.trim() || undefined,
				password: value.password?.trim() || undefined,
				role: value.role,
			});
		},
	});

	return (
		<div className="mx-auto max-w-xl py-6">
			<form
				onSubmit={(e) => {
					e.preventDefault();
					e.stopPropagation();
					form.handleSubmit();
				}}
			>
				<Card>
					<CardHeader>
						<CardTitle className="text-xl">{title}</CardTitle>
						<CardDescription>{description}</CardDescription>
					</CardHeader>
					<CardContent>
						<FieldGroup>
							<form.Field
								name="name"
								children={(field) => {
									const isInvalid =
										field.state.meta.isTouched && !field.state.meta.isValid;
									return (
										<Field data-invalid={isInvalid}>
											<FieldLabel htmlFor={field.name}>Full Name</FieldLabel>
											<Input
												id={field.name}
												name={field.name}
												placeholder="John Doe"
												value={field.state.value}
												onBlur={field.handleBlur}
												onChange={(e) => {
													const newName = e.target.value;
													field.handleChange(newName);
													if (!isUsernameCustom) {
														const derived = toUsername(newName);
														form.setFieldValue("username", derived);
														if (useFinquoEmail) {
															form.setFieldValue(
																"email",
																derived ? `${derived}@finquo.ai` : "",
															);
														}
													}
												}}
												aria-invalid={isInvalid}
												disabled={isPending}
											/>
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

							<form.Field
								name="username"
								children={(field) => {
									const isInvalid =
										field.state.meta.isTouched && !field.state.meta.isValid;
									return (
										<Field data-invalid={isInvalid}>
											<FieldLabel htmlFor={field.name}>Username</FieldLabel>
											<Input
												id={field.name}
												name={field.name}
												placeholder="john.doe"
												value={field.state.value}
												onBlur={field.handleBlur}
												onChange={(e) => {
													setIsUsernameCustom(true);
													const newUsername = e.target.value
														.toLowerCase()
														.replace(/\s+/g, ".")
														.replace(/[^a-z0-9.]/g, "");
													field.handleChange(newUsername);
													if (useFinquoEmail) {
														form.setFieldValue(
															"email",
															newUsername ? `${newUsername}@finquo.ai` : "",
														);
													}
												}}
												aria-invalid={isInvalid}
												disabled={isPending}
											/>
											<FieldDescription>
												Derived automatically from name, but can be customized.
											</FieldDescription>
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

							<form.Field
								name="email"
								children={(field) => {
									const isInvalid =
										field.state.meta.isTouched && !field.state.meta.isValid;
									return (
										<Field data-invalid={isInvalid}>
											<FieldLabel htmlFor={field.name}>
												Email Address
											</FieldLabel>
											<Input
												id={field.name}
												name={field.name}
												type="email"
												placeholder="user@example.com"
												value={field.state.value}
												onBlur={field.handleBlur}
												onChange={(e) =>
													field.handleChange(e.target.value.toLowerCase())
												}
												aria-invalid={isInvalid}
												disabled={isPending || useFinquoEmail}
											/>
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

							<Field orientation="horizontal">
								<Checkbox
									id="use-finquo-email"
									checked={useFinquoEmail}
									onCheckedChange={(checked) => {
										const isChecked = Boolean(checked);
										setUseFinquoEmail(isChecked);
										if (isChecked) {
											const uName = form
												.getFieldValue("username")
												?.toLowerCase();
											form.setFieldValue(
												"email",
												uName ? `${uName}@finquo.ai` : "",
											);
										}
									}}
									disabled={isPending}
								/>
								<FieldLabel htmlFor="use-finquo-email">
									Use @finquo.ai email (
									{form.state.values.username
										? `${form.state.values.username.toLowerCase()}@finquo.ai`
										: "...@finquo.ai"}
									)
								</FieldLabel>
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
												placeholder="Enter phone number"
												value={field.state.value ?? ""}
												onBlur={field.handleBlur}
												onChange={(val) => field.handleChange(val || undefined)}
												aria-invalid={isInvalid}
												disabled={isPending}
											/>
											<FieldDescription>
												International format, e.g. +919876543210.
											</FieldDescription>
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

							<form.Field
								name="role"
								children={(field) => {
									const isInvalid =
										field.state.meta.isTouched && !field.state.meta.isValid;
									return (
										<Field data-invalid={isInvalid}>
											<FieldLabel htmlFor={field.name}>Role</FieldLabel>
											<Select
												items={selectableRoles}
												value={field.state.value}
												disabled={isPending}
												onValueChange={(val) => {
													if (val) field.handleChange(val as Role);
												}}
											>
												<SelectTrigger id={field.name}>
													<SelectValue placeholder="Select a role" />
												</SelectTrigger>
												<SelectContent>
													<SelectGroup>
														{selectableRoles.map((item) => (
															<SelectItem key={item.value} value={item.value}>
																{item.label}
															</SelectItem>
														))}
													</SelectGroup>
												</SelectContent>
											</Select>
											<FieldDescription>
												Determines user permissions and access rights. Teacher,
												scheduler, and student accounts come from their own
												pages.
											</FieldDescription>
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

							<form.Field
								name="password"
								children={(field) => {
									const isInvalid =
										field.state.meta.isTouched && !field.state.meta.isValid;
									return (
										<Field data-invalid={isInvalid}>
											<FieldLabel htmlFor={field.name}>Password</FieldLabel>
											<InputGroup>
												<InputGroupInput
													id={field.name}
													name={field.name}
													type="text"
													placeholder="Auto-generated if left blank"
													value={field.state.value ?? ""}
													onBlur={field.handleBlur}
													onChange={(e) => field.handleChange(e.target.value)}
													aria-invalid={isInvalid}
													disabled={isPending}
												/>
												<InputGroupAddon align="inline-end">
													<InputGroupButton
														type="button"
														size="xs"
														disabled={isPending}
														onClick={() =>
															field.handleChange(
																generateDefaultPassword({
																	name: form.getFieldValue("name"),
																	email: form.getFieldValue("email"),
																	number: form.getFieldValue("phoneNumber"),
																}),
															)
														}
													>
														<WandSparklesIcon />
														Generate
													</InputGroupButton>
												</InputGroupAddon>
											</InputGroup>
											<FieldDescription>
												Leave blank to auto-generate a password. User can change
												it after logging in.
											</FieldDescription>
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
					</CardContent>
					<CardFooter className="flex justify-end gap-3 pt-6">
						<Button variant="outline" asChild disabled={isPending}>
							<Link href={cancelHref as "/"}>Cancel</Link>
						</Button>
						<Button type="submit" disabled={isPending}>
							{isPending ? <Spinner /> : <UserPlusIcon />}
							Create User
						</Button>
					</CardFooter>
				</Card>
			</form>
		</div>
	);
}
