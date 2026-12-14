"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { generateDefaultPassword } from "backend/config";
import { PlusIcon, Trash2Icon, WandSparklesIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { sileo as toast } from "sileo";
import type { LanguageCodes } from "utils";
import { Languages, PhoneNumberZod } from "utils";
import { z } from "zod";
import {
	Frame,
	FrameDescription,
	FrameHeader,
	FramePanel,
	FrameTitle,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
	FieldLegend,
	FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { UserFormSelector } from "@/components/user-selector";
import { api, refetchAPIs } from "@/hooks/api";
import type { GetFormZod } from "@/lib/utils";

const createTeacherSchema = z.object({
	name: z.string().trim().min(1, "Name is required"),
	username: z.string().optional(),
	email: z.string().trim().email("Please enter a valid email address"),
	phoneNumber: PhoneNumberZod.optional(),
	password: z
		.string()
		.min(6, "Password must be at least 6 characters")
		.optional()
		.or(z.literal("")),
	supervisorId: z.string().optional(),
	languages: z.array(z.string()).default([]),
	experiences: z
		.array(
			z.object({
				title: z.string(),
				organization: z.string(),
				description: z.string().optional(),
				startedAt: z.string(),
				endedAt: z.string().optional(),
				createdAt: z.string(),
			}),
		)
		.default([]),
});

const toUsername = (str: string) => {
	return str
		.toLowerCase()
		.trim()
		.replace(/\s+/g, ".")
		.replace(/[^a-z0-9.]/g, "");
};

type CreateTeacherValues = z.infer<typeof createTeacherSchema>;

export default function Page() {
	const router = useRouter();
	const [useFinquoEmail, setUseFinquoEmail] = useState(false);
	const [isUsernameCustom, setIsUsernameCustom] = useState(false);

	const { mutateAsync, isPending } = useMutation(
		api.core.teacher.create.mutationOptions({
			onSuccess: () => {
				refetchAPIs([api.core.teacher.list.queryKey()]);
				toast.success({ title: "Teacher created successfully" });
				router.push("/teachers");
			},
			onError: (err: { message?: string }) => {
				toast.error({ title: err.message || "Failed to create teacher" });
			},
		}),
	);

	const form = useForm({
		defaultValues: {} as CreateTeacherValues,
		validators: {
			onSubmit: createTeacherSchema as GetFormZod<typeof createTeacherSchema>,
		},
		onSubmit: async ({ value }) => {
			await mutateAsync({
				user: {
					name: value.name.trim(),
					email: value.email.trim().toLowerCase(),
					phoneNumber: value.phoneNumber?.trim() || undefined,
				},
				teacher: {
					supervisorId: value.supervisorId || undefined,
					languages: value.languages as LanguageCodes[],
					experiences: value.experiences,
				},
				password: value.password?.trim() || undefined,
			});
		},
	});

	return (
		<Frame>
			<FrameHeader>
				<FrameTitle>Create New Teacher</FrameTitle>
				<FrameDescription>
					Add a teacher account and assign their supervisor, languages, and
					experience.
				</FrameDescription>
			</FrameHeader>
			<FramePanel>
				<form
					onSubmit={(e) => {
						e.preventDefault();
						e.stopPropagation();
						form.handleSubmit();
					}}
				>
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
											value={field.state.value ?? ""}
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
										<FieldLabel htmlFor={field.name}>Email Address</FieldLabel>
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
								id="use-finquo-email-teacher"
								checked={useFinquoEmail}
								onCheckedChange={(checked) => {
									const isChecked = Boolean(checked);
									setUseFinquoEmail(isChecked);
									if (isChecked) {
										const uName = form.getFieldValue("username")?.toLowerCase();
										form.setFieldValue(
											"email",
											uName ? `${uName}@finquo.ai` : "",
										);
									}
								}}
								disabled={isPending}
							/>
							<FieldLabel htmlFor="use-finquo-email-teacher">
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
										<Input
											id={field.name}
											name={field.name}
											type="tel"
											placeholder="+919876543210"
											value={field.state.value ?? ""}
											onBlur={field.handleBlur}
											onChange={(e) =>
												field.handleChange(e.target.value || undefined)
											}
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

						<form.Field
							name="supervisorId"
							children={(field) => (
								<UserFormSelector
									id={field.name}
									label="Supervisor"
									value={field.state.value}
									onValueChange={(val) => field.handleChange(val || undefined)}
									api={api.core.scheduler.list.queryOptions()}
									disabled={isPending}
								/>
							)}
						/>

						<FieldSet>
							<FieldLegend>Languages</FieldLegend>
							<FieldGroup data-slot="checkbox-group">
								{Object.entries(Languages).map(([code, label]) => (
									<form.Field
										key={code}
										name="languages"
										children={(field) => {
											const checked = (field.state.value ?? []).includes(
												code as LanguageCodes,
											);
											return (
												<Field orientation="horizontal">
													<Checkbox
														id={`teacher-lang-${code}`}
														checked={checked}
														onCheckedChange={(isChecked) => {
															const current = field.state.value ?? [];
															if (isChecked) {
																field.handleChange([
																	...current,
																	code as LanguageCodes,
																]);
															} else {
																field.handleChange(
																	current.filter((c: string) => c !== code),
																);
															}
														}}
														disabled={isPending}
													/>
													<FieldLabel htmlFor={`teacher-lang-${code}`}>
														{label}
													</FieldLabel>
												</Field>
											);
										}}
									/>
								))}
							</FieldGroup>
						</FieldSet>

						<FieldSet>
							<FieldLegend>Experiences</FieldLegend>
							<FieldDescription>
								Manage past teaching experiences.
							</FieldDescription>
							<form.Field
								name="experiences"
								mode="array"
								children={(field) => {
									const items = field.state.value ?? [];
									return (
										<div className="space-y-3">
											{items.length === 0 ? (
												<Button
													type="button"
													variant="outline"
													size="sm"
													onClick={() =>
														field.pushValue({
															title: "",
															organization: "",
															description: "",
															startedAt: new Date().toISOString(),
															endedAt: undefined,
															createdAt: new Date().toISOString(),
														})
													}
													disabled={isPending}
												>
													<PlusIcon />
													Add Experience
												</Button>
											) : (
												<>
													{items.map((_, index) => (
														<ExperienceItem
															key={index}
															index={index}
															form={form}
															isPending={isPending}
															onRemove={() => field.removeValue(index)}
														/>
													))}
													<Button
														type="button"
														variant="outline"
														size="sm"
														onClick={() =>
															field.pushValue({
																title: "",
																organization: "",
																description: "",
																startedAt: new Date().toISOString(),
																endedAt: undefined,
																createdAt: new Date().toISOString(),
															})
														}
														disabled={isPending}
													>
														<PlusIcon />
														Add Experience
													</Button>
												</>
											)}
										</div>
									);
								}}
							/>
						</FieldSet>

						<form.Subscribe
							selector={(state) => [state.canSubmit, state.isDirty]}
							children={([canSubmit, isDirty]) => (
								<ButtonGroup>
									<Button variant="outline" asChild disabled={isPending}>
										<Link href="/teachers">Cancel</Link>
									</Button>
									<Button
										type="submit"
										disabled={!canSubmit || !isDirty || isPending}
									>
										{isPending ? <Spinner /> : <PlusIcon />}
										Create Teacher
									</Button>
								</ButtonGroup>
							)}
						/>
					</FieldGroup>
				</form>
			</FramePanel>
		</Frame>
	);
}

function ExperienceItem({
	index,
	form,
	isPending,
	onRemove,
}: {
	index: number;
	form: any;
	isPending: boolean;
	onRemove: () => void;
}) {
	return (
		<div className="space-y-3 rounded-lg border p-4">
			<div className="flex items-start justify-between">
				<span className="font-medium text-muted-foreground text-sm">
					Experience #{index + 1}
				</span>
				<Button
					type="button"
					variant="destructive"
					size="icon-xs"
					onClick={onRemove}
					disabled={isPending}
				>
					<Trash2Icon />
				</Button>
			</div>
			<FieldGroup>
				<form.Field
					name={`experiences[${index}].title`}
					children={(subField: any) => (
						<Field>
							<FieldLabel htmlFor={subField.name}>Title</FieldLabel>
							<Input
								id={subField.name}
								value={subField.state.value}
								onBlur={subField.handleBlur}
								onChange={(e) => subField.handleChange(e.target.value)}
								placeholder="e.g. Senior Math Teacher"
								disabled={isPending}
							/>
						</Field>
					)}
				/>
				<form.Field
					name={`experiences[${index}].organization`}
					children={(subField: any) => (
						<Field>
							<FieldLabel htmlFor={subField.name}>Organization</FieldLabel>
							<Input
								id={subField.name}
								value={subField.state.value}
								onBlur={subField.handleBlur}
								onChange={(e) => subField.handleChange(e.target.value)}
								placeholder="e.g. Greenwood High"
								disabled={isPending}
							/>
						</Field>
					)}
				/>
				<form.Field
					name={`experiences[${index}].description`}
					children={(subField: any) => (
						<Field>
							<FieldLabel htmlFor={subField.name}>Description</FieldLabel>
							<Input
								id={subField.name}
								value={subField.state.value ?? ""}
								onBlur={subField.handleBlur}
								onChange={(e) => subField.handleChange(e.target.value)}
								disabled={isPending}
							/>
						</Field>
					)}
				/>
				<div className="grid grid-cols-2 gap-4">
					<form.Field
						name={`experiences[${index}].startedAt`}
						children={(subField: any) => (
							<Field>
								<FieldLabel htmlFor={subField.name}>Start Date</FieldLabel>
								<Input
									id={subField.name}
									type="date"
									value={
										subField.state.value
											? String(subField.state.value).split("T")[0]
											: ""
									}
									onBlur={subField.handleBlur}
									onChange={(e) => subField.handleChange(e.target.value)}
									disabled={isPending}
								/>
							</Field>
						)}
					/>
					<form.Field
						name={`experiences[${index}].endedAt`}
						children={(subField: any) => (
							<Field>
								<FieldLabel htmlFor={subField.name}>End Date</FieldLabel>
								<Input
									id={subField.name}
									type="date"
									value={
										subField.state.value
											? String(subField.state.value).split("T")[0]
											: ""
									}
									onBlur={subField.handleBlur}
									onChange={(e) =>
										subField.handleChange(e.target.value || undefined)
									}
									disabled={isPending}
								/>
							</Field>
						)}
					/>
				</div>
			</FieldGroup>
		</div>
	);
}
