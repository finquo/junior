"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { type PaymentMethod, PaymentMethodZod } from "backend/config";
import { useRouter } from "next/navigation";
import { sileo as toast } from "sileo";
import { getCurrencySymbol } from "utils";
import z from "zod";
import { PaymentMethodField } from "@/components/custom/payment-method-field";
import { FieldGroup } from "@/components/ui/field";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import type { GetFormZod } from "@/lib/utils";
import {
	AmountField,
	PaidAtField,
	SubmitActions,
	TransactionIdField,
} from "./fields";

const editPaymentSchema = z.object({
	amount: z.string().trim().min(1, "Amount is required"),
	paymentMethod: PaymentMethodZod,
	paidAt: z.string().optional(),
	transactionId: z.string().trim().optional(),
});

type CoursePayment = NonNullable<
	API_Returns["core"]["coursePayment"]["get"]
>;

export function EditCoursePaymentForm({
	payment,
}: {
	payment: CoursePayment;
}) {
	const router = useRouter();
	const remaining = payment.enrollment?.remaining ?? 0;
	const max = remaining + payment.amount;
	const symbol = getCurrencySymbol(payment.currency);

	const { mutateAsync, isPending } = useMutation(
		api.core.coursePayment.update.mutationOptions({
			onSuccess: (_data, input) => {
				refetchAPIs([
					api.core.coursePayment.get.queryKey({ input: { id: input.id } }),
					api.core.coursePayment.list.queryKey({ input: {} }),
					api.core.coursePayment.enrollments.queryKey({
						input: { studentId: payment.studentId },
					}),
				]);
				toast.success({ title: "Course payment updated" });
				router.push(`/courses/payments/${payment.id}` as "/");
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
			amount: String(payment.amount),
			paymentMethod: payment.paymentMethod,
			paidAt: payment.paidAt
				? new Date(payment.paidAt).toISOString().slice(0, 10)
				: "",
			transactionId: payment.transactionId ?? undefined,
		} as z.infer<typeof editPaymentSchema>,
		validators: {
			onSubmit: editPaymentSchema as GetFormZod<typeof editPaymentSchema>,
		},
		onSubmit: async ({ value }) => {
			const amount = Number(value.amount);

			if (Number.isNaN(amount) || amount <= 0) {
				toast.error({ title: "Amount must be a positive number" });
				return;
			}

			if (amount > max) {
				toast.error({
					title: "Amount cannot exceed the remaining amount",
					description: `Up to ${symbol}${max.toLocaleString()} allowed for this payment`,
				});
				return;
			}

			await mutateAsync({
				id: payment.id,
				amount,
				paymentMethod: value.paymentMethod,
				paidAt: value.paidAt ? new Date(value.paidAt) : undefined,
				transactionId: value.transactionId || undefined,
			});
		},
	});

	return (
		<form
			onSubmit={(event) => {
				event.preventDefault();
				event.stopPropagation();
				form.handleSubmit();
			}}
		>
			<FieldGroup>
				<div className="grid grid-cols-2 gap-4">
					<form.Field
						name="amount"
						children={(field) => (
							<AmountField
								value={field.state.value}
								symbol={symbol}
								remaining={max}
								label="Up to"
								isPending={isPending}
								onBlur={field.handleBlur}
								onChange={(next) => field.handleChange(next)}
							/>
						)}
					/>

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
				</div>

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
							onReset={() => form.reset()}
							label="Save Changes"
						/>
					)}
				/>
			</FieldGroup>
		</form>
	);
}
