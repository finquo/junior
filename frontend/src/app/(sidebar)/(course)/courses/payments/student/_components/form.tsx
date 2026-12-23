"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { HandCoinsIcon } from "lucide-react";
import { useState } from "react";
import { sileo as toast } from "sileo";
import { type CurrencyCode, CurrencyZod, getCurrencySymbol } from "utils";
import z from "zod";
import { CurrencyCombobox } from "@/components/custom/code-combobox";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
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
import { UserFormSelector } from "@/components/user-selector";
import { api, refetchAPIs } from "@/hooks/api";
import type { GetFormZod } from "@/lib/utils";

const formSchema = z.object({
	studentId: z.string().min(1, "Select a student"),
	courseId: z.string().min(1, "Select a course"),
	currency: CurrencyZod,
	amount: z.number().int().min(0, "Amount must be 0 or more"),
	remaining: z.number().int().min(0, "Remaining must be 0 or more"),
	payment: z.number().int().min(0, "Payment must be 0 or more"),
});

export function StudentCoursePaymentForm() {
	const [selectedStudentId, setSelectedStudentId] = useState("");

	const { data: courses = [], isPending: isCoursesPending } = useQuery({
		...api.core.student.listCourses.queryOptions({
			input: { studentId: selectedStudentId },
		}),
		enabled: Boolean(selectedStudentId),
	});

	const updatePayment = useMutation(
		api.core.student.updateCoursePayment.mutationOptions({
			onSuccess: () => {
				refetchAPIs([
					api.core.student.listCourses.queryKey({
						input: { studentId: selectedStudentId },
					}),
				]);
				toast.success({ title: "Course payment updated" });
			},
			onError: (error) => {
				toast.error({
					title: error.message || "Failed to update course payment",
				});
			},
		}),
	);

	const form = useForm({
		defaultValues: {
			studentId: "",
			courseId: "",
			currency: "INR" as CurrencyCode,
			amount: 0,
			remaining: 0,
			payment: 0,
		} as z.infer<typeof formSchema>,
		validators: {
			onSubmit: formSchema as GetFormZod<typeof formSchema>,
		},
		onSubmit: async ({ value }) => {
			if (value.payment <= 0) {
				toast.error({ title: "Enter the amount paid by the student" });
				return;
			}

			if (value.payment > value.remaining) {
				toast.error({
					title: "Payment cannot exceed the remaining amount",
				});
				return;
			}

			const remainingAfter = value.remaining - value.payment;

			await updatePayment.mutateAsync({
				studentId: value.studentId,
				courseId: value.courseId,
				currency: value.currency,
				amount: value.amount,
				remaining: remainingAfter,
			});

			form.setFieldValue("remaining", remainingAfter);
			form.setFieldValue("payment", 0);
		},
	});

	const selectCourse = (courseId: string) => {
		form.setFieldValue("courseId", courseId);
		const selected = courses.find((item) => item.courseId === courseId);
		if (!selected) return;
		form.setFieldValue("amount", selected.amount);
		form.setFieldValue("remaining", selected.remaining);
		form.setFieldValue("payment", 0);
		form.setFieldValue("currency", selected.currency);
	};

	const isPending = updatePayment.isPending;

	return (
		<form
			onSubmit={(event) => {
				event.preventDefault();
				event.stopPropagation();
				form.handleSubmit();
			}}
		>
			<FieldGroup>
				<form.Field
					name="studentId"
					children={(field) => (
						<UserFormSelector
							id={field.name}
							label="Student"
							value={field.state.value}
							onValueChange={(id) => {
								const nextId = id ?? "";
								field.handleChange(nextId);
								setSelectedStudentId(nextId);
								form.setFieldValue("courseId", "");
								form.setFieldValue("amount", 0);
								form.setFieldValue("remaining", 0);
								form.setFieldValue("payment", 0);
							}}
							disabled={isPending}
							api={api.core.student.list.queryOptions()}
						/>
					)}
				/>

				{selectedStudentId && !isCoursesPending && courses.length === 0 && (
					<Alert>
						<AlertTitle>No Courses Assigned</AlertTitle>
						<AlertDescription>
							This student is not enrolled in any courses yet.
						</AlertDescription>
					</Alert>
				)}

				<form.Field
					name="courseId"
					children={(field) => (
						<Field data-invalid={field.state.meta.errors.length > 0}>
							<FieldLabel htmlFor="courseId">Course</FieldLabel>
							<Select
								value={field.state.value}
								onValueChange={(value) => value && selectCourse(value)}
								disabled={!selectedStudentId || isCoursesPending || isPending}
							>
								<SelectTrigger id="courseId" className="w-full min-w-[200px]">
									<SelectValue
										placeholder={
											isCoursesPending
												? "Loading courses..."
												: "Select a student's course"
										}
									/>
								</SelectTrigger>
								<SelectContent>
									<SelectGroup>
										{courses.map((course) => (
											<SelectItem key={course.courseId} value={course.courseId}>
												{course.name} ({getCurrencySymbol(course.currency)}
												{course.remaining.toLocaleString()} /{" "}
												{getCurrencySymbol(course.currency)}
												{course.amount.toLocaleString()})
											</SelectItem>
										))}
									</SelectGroup>
								</SelectContent>
							</Select>
							<FieldError errors={field.state.meta.errors} />
						</Field>
					)}
				/>

				<div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 lg:grid-cols-4">
					<form.Field
						name="currency"
						children={(field) => (
							<Field>
								<FieldLabel htmlFor="currency">Currency</FieldLabel>
								<CurrencyCombobox
									id="currency"
									value={field.state.value}
									onValueChange={(next) => field.handleChange(next)}
									disabled={isPending}
								/>
							</Field>
						)}
					/>

					<form.Subscribe
						selector={(s) => s.values.currency}
						children={(currency) => {
							const symbol = getCurrencySymbol(currency);
							return (
								<>
									<form.Field
										name="amount"
										children={(field) => (
											<Field data-invalid={field.state.meta.errors.length > 0}>
												<FieldLabel htmlFor="amount">
													Total Amount ({symbol})
												</FieldLabel>
												<Input
													id="amount"
													type="number"
													min={0}
													value={field.state.value}
													onBlur={field.handleBlur}
													readOnly
													disabled
												/>
												<FieldDescription>
													Total fee for this student's course. It does not
													change when recording a payment.
												</FieldDescription>
												<FieldError errors={field.state.meta.errors} />
											</Field>
										)}
									/>

									<form.Field
										name="remaining"
										children={(field) => (
											<Field data-invalid={field.state.meta.errors.length > 0}>
												<FieldLabel htmlFor="remaining">
													Remaining ({symbol})
												</FieldLabel>
												<form.Subscribe
													selector={(state) => state.values.payment}
												>
													{(payment) => (
														<>
															<Input
																id="remaining"
																type="number"
																min={0}
																value={field.state.value - payment}
																onBlur={field.handleBlur}
																readOnly
																disabled
															/>
															<FieldDescription>
																{payment > 0
																	? `${symbol}${field.state.value.toLocaleString()} left before this payment, minus ${symbol}${payment.toLocaleString()} paid now.`
																	: "Amount still left to pay. Enter the amount paid now to see it reduce."}
															</FieldDescription>
														</>
													)}
												</form.Subscribe>
												<FieldError errors={field.state.meta.errors} />
											</Field>
										)}
									/>
									<form.Field
										name="payment"
										children={(field) => (
											<Field data-invalid={field.state.meta.errors.length > 0}>
												<FieldLabel htmlFor="payment">
													Amount paid now ({symbol})
												</FieldLabel>
												<Input
													id="payment"
													type="number"
													min={0}
													value={field.state.value}
													onBlur={field.handleBlur}
													onChange={(e) =>
														field.handleChange(Number(e.target.value) || 0)
													}
													disabled={isPending || !form.state.values.courseId}
												/>
												<form.Subscribe
													selector={(state) => state.values.remaining}
												>
													{(remaining) => (
														<FieldDescription>
															{field.state.value > remaining
																? `Exceeds remaining by ${symbol}${(field.state.value - remaining).toLocaleString()} (max ${symbol}${remaining.toLocaleString()})`
																: `Max ${symbol}${remaining.toLocaleString()}`}
														</FieldDescription>
													)}
												</form.Subscribe>
												<FieldError errors={field.state.meta.errors} />
											</Field>
										)}
									/>
									<form.Subscribe
										selector={(state) =>
											[
												state.values.amount,
												state.values.remaining,
												state.values.payment,
											] as const
										}
										children={([amount, remaining, payment]) => {
											const after = remaining - payment;
											return (
												<div className="col-span-full rounded-lg border bg-muted/40 p-3 text-sm">
													<p className="font-medium">
														How remaining is calculated
													</p>
													<p className="text-muted-foreground">
														Remaining = course fee − payments recorded. Each new
														payment reduces it.
													</p>
													<div className="mt-1">
														<p>
															{symbol}
															{amount.toLocaleString()} − {symbol}
															{(amount - remaining).toLocaleString()} − {symbol}
															{payment.toLocaleString()} ={" "}
															<span
																className={
																	after < 0
																		? "font-medium text-destructive"
																		: "font-medium"
																}
															>
																{symbol}
																{after.toLocaleString()}
															</span>
														</p>
														<p className="text-muted-foreground text-xs">
															course fee − paid so far − this payment =
															remaining after
														</p>
													</div>
												</div>
											);
										}}
									/>
								</>
							);
						}}
					/>
				</div>

				<form.Subscribe
					selector={(s) => [s.canSubmit, s.values.courseId] as const}
					children={([canSubmit, courseId]) => (
						<Button
							type="submit"
							disabled={!canSubmit || !courseId || isPending}
						>
							{isPending ? <Spinner /> : <HandCoinsIcon />}
							Record Payment
						</Button>
					)}
				/>
			</FieldGroup>
		</form>
	);
}
