"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { type PaymentMethod, PaymentMethodZod } from "backend/config";
import { useState } from "react";
import { sileo as toast } from "sileo";
import { getCurrencySymbol } from "utils";
import z from "zod";
import { PaymentMethodField } from "@/components/custom/payment-method-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
	Field,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { UserFormSelector } from "@/components/user-selector";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import type { GetFormZod } from "@/lib/utils";
import { PaidAtField, SubmitActions, TransactionIdField } from "./fields";
import { QuickAmountField } from "./quick-amount";

const newPaymentSchema = z.object({
	studentId: z.string().min(1, "Student is required"),
	courseId: z.string().min(1, "Course is required"),
	amount: z.string().trim().min(1, "Amount is required"),
	paymentMethod: PaymentMethodZod,
	paidAt: z.string().optional(),
	transactionId: z.string().trim().optional(),
});

type Enrollment =
	API_Returns["core"]["coursePayment"]["enrollments"][number];

export function NewCoursePaymentForm() {
	const [selectedStudentId, setSelectedStudentId] = useState("");
	const [selectedCourseId, setSelectedCourseId] = useState("");

	const { data: enrollments = [] } = useQuery({
		...api.core.coursePayment.enrollments.queryOptions({
			input: { studentId: selectedStudentId },
		}),
		enabled: Boolean(selectedStudentId),
	});

	const selectedEnrollment = enrollments.find(
		(enrollment: Enrollment) => enrollment.courseId === selectedCourseId,
	);
	const currency = selectedEnrollment?.currency ?? "INR";
	const symbol = getCurrencySymbol(currency);
	const remaining = selectedEnrollment?.remaining ?? 0;

	const { mutateAsync, isPending } = useMutation(
		api.core.coursePayment.create.mutationOptions({
			onSuccess: () => {
				refetchAPIs([
					api.core.coursePayment.list.queryKey({ input: {} }),
					api.core.coursePayment.enrollments.queryKey({
						input: { studentId: selectedStudentId },
					}),
				]);
				toast.success({ title: "Course payment recorded" });
			},
			onError: (error) => {
				toast.error({
					title: error.message || "Failed to record course payment",
				});
			},
		}),
	);

	const form = useForm({
		defaultValues: {
			studentId: "",
			courseId: "",
			amount: "",
			paidAt: new Date().toISOString().slice(0, 10),
			transactionId: undefined,
		} as z.infer<typeof newPaymentSchema>,
		validators: {
			onSubmit: newPaymentSchema as GetFormZod<typeof newPaymentSchema>,
		},
		onSubmit: async ({ value }) => {
			const amount = Number(value.amount);

			if (Number.isNaN(amount) || amount <= 0) {
				toast.error({ title: "Amount must be a positive number" });
				return;
			}

			if (amount > remaining) {
				toast.error({
					title: "Amount cannot exceed the remaining amount",
					description: `Up to ${symbol}${remaining.toLocaleString()} allowed`,
				});
				return;
			}

			await mutateAsync({
				studentId: value.studentId,
				courseId: value.courseId,
				amount,
				paymentMethod: value.paymentMethod,
				paidAt: value.paidAt ? new Date(value.paidAt) : undefined,
				transactionId: value.transactionId || undefined,
			});

			form.reset();
			setSelectedStudentId("");
			setSelectedCourseId("");
		},
	});

	const quickAmounts = [
		...(selectedEnrollment
			? [selectedEnrollment.amount, selectedEnrollment.remaining]
			: []),
		500,
		1000,
		5000,
		10000,
	].filter(
		(value, index, values) =>
			value > 0 && values.indexOf(value) === index,
	);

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
								field.handleChange(id ?? "");
								setSelectedStudentId(id ?? "");
								setSelectedCourseId("");
								form.setFieldValue("courseId", "");
								form.setFieldValue("amount", "");
							}}
							disabled={isPending}
							api={api.core.student.list.queryOptions()}
						/>
					)}
				/>

				{selectedStudentId && enrollments.length === 0 && (
					<Alert variant="destructive">
						<AlertTitle>Course Required</AlertTitle>
						<AlertDescription>
							Assign a course to this student before recording payments.
						</AlertDescription>
					</Alert>
				)}

				<form.Field
					name="courseId"
					children={(field) => (
						<Field>
							<FieldLabel htmlFor={field.name}>Course</FieldLabel>
							<Select
								value={field.state.value}
								onValueChange={(value) => {
									field.handleChange(value);
									setSelectedCourseId(value);
									form.setFieldValue("amount", "");
								}}
								disabled={isPending || !selectedStudentId}
							>
								<SelectTrigger id={field.name} className="w-full">
									<SelectValue
										placeholder="Select a course"
										children={(courseId: string) => (
											<span>
												{enrollments.find(
													(enrollment: Enrollment) =>
														enrollment.courseId === courseId,
												)?.name ?? courseId}
											</span>
										)}
									/>
								</SelectTrigger>
								<SelectContent>
									<SelectGroup>
										{enrollments.map((enrollment: Enrollment) => (
											<SelectItem
												key={enrollment.courseId}
												value={enrollment.courseId}
											>
												{enrollment.name}
											</SelectItem>
										))}
									</SelectGroup>
								</SelectContent>
							</Select>
						</Field>
					)}
				/>

				{selectedEnrollment && remaining <= 0 && (
					<Alert variant="destructive">
						<AlertTitle>Fully Paid</AlertTitle>
						<AlertDescription>
							This course has no remaining balance to record.
						</AlertDescription>
					</Alert>
				)}

				<form.Field
					name="amount"
					children={(field) => (
						<QuickAmountField
							value={field.state.value}
							symbol={symbol}
							remaining={remaining}
							quickAmounts={quickAmounts}
							isPending={isPending}
							onBlur={field.handleBlur}
							onChange={(next) => field.handleChange(next)}
						/>
					)}
				/>

				<div className="grid grid-cols-2 gap-4">
					<form.Field
						name="paidAt"
						children={(field) => (
							<PaidAtField
								value={field.state.value ?? ""}
								isPending={isPending}
								onChange={(next) => field.handleChange(next)}
							/>
						)}
					/>

					<form.Field
						name="paymentMethod"
						children={(field) => (
							<PaymentMethodField
								value={field.state.value}
								isPending={isPending}
								onChange={(next) => field.handleChange(next as PaymentMethod)}
							/>
						)}
					/>
				</div>

				<form.Field
					name="transactionId"
					children={(field) => (
						<TransactionIdField
							value={field.state.value}
							isPending={isPending}
							onBlur={field.handleBlur}
							onChange={(next) => field.handleChange(next)}
						/>
					)}
				/>

				<form.Subscribe
					selector={(state) => state}
					children={(state) => (
						<SubmitActions
							isPending={isPending}
							isDirty={state.isDirty}
							canSubmit={state.canSubmit}
							onReset={() => {
								form.reset();
								setSelectedStudentId("");
								setSelectedCourseId("");
							}}
							submitDisabled={!selectedEnrollment || remaining <= 0}
							label="Record Payment"
						/>
					)}
				/>
			</FieldGroup>
		</form>
	);
}
