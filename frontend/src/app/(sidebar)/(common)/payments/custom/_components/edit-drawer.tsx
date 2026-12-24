"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { customOrderZod } from "backend/config";
import { PenIcon } from "lucide-react";
import { useState } from "react";
import { sileo as toast } from "sileo";
import { getCurrencySymbol } from "utils";
import type { z } from "zod";
import { DateTimePicker } from "@/components/custom/date-time-picker";
import { Button } from "@/components/ui/button";
import {
	DrawerClose,
	DrawerContent,
	DrawerDescription,
	DrawerFooter,
	DrawerHeader,
	DrawerInner,
	DrawerTitle,
} from "@/components/ui/drawer";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import type { GetFormZod } from "@/lib/utils";

type PaymentRecord = API_Returns["core"]["purchaseOrder"]["list"][number];

const editSchema = customOrderZod.pick({ amount: true, expiresAt: true });

export function EditPaymentDrawer({
	order,
	onSaved,
}: {
	order: PaymentRecord;
	onSaved: () => void;
}) {
	const [unlimited, setUnlimited] = useState(!order.expiresAt);
	const amountLocked = !!order.cfOrderId;

	const update = useMutation(
		api.core.purchaseOrder.update.mutationOptions({
			onSuccess: () => {
				refetchAPIs([
					api.core.purchaseOrder.list.queryKey({ input: { type: "custom" } }),
				]);
				toast.success({ title: "Payment link updated" });
				onSaved();
			},
			onError: (error) => {
				toast.error({ title: error.message || "Failed to update the link" });
			},
		}),
	);

	const form = useForm({
		defaultValues: {
			amount: order.amount,
			expiresAt: order.expiresAt ? new Date(order.expiresAt) : undefined,
		} as z.infer<typeof editSchema>,
		validators: {
			onSubmit: editSchema as GetFormZod<typeof editSchema>,
		},
		onSubmit: async ({ value }) => {
			await update.mutateAsync({
				id: order.id,
				amount: value.amount,
				expiresAt: unlimited ? null : value.expiresAt,
			});
		},
	});

	const isPending = update.isPending;

	return (
		<DrawerContent>
			<DrawerHeader>
				<DrawerTitle>Quick edit</DrawerTitle>
				<DrawerDescription>
					Change the amount or when this payment link expires.
				</DrawerDescription>
			</DrawerHeader>

			<DrawerInner asChild>
				<form
					noValidate
					onSubmit={(event) => {
						event.preventDefault();
						event.stopPropagation();
						form.handleSubmit();
					}}
				>
					<FieldGroup>
						<form.Field
							name="amount"
							children={(field) => {
								const isInvalid = !field.state.meta.isValid;
								return (
									<Field data-invalid={isInvalid}>
										<FieldLabel htmlFor={field.name}>
											Total amount ({getCurrencySymbol(order.currency)})
										</FieldLabel>
										<Input
											id={field.name}
											inputMode="numeric"
											autoComplete="off"
											value={field.state.value ?? ""}
											onBlur={field.handleBlur}
											onChange={(event) => {
												const digits = event.target.value.replace(/\D/g, "");
												field.handleChange(
													digits ? Number(digits) : (undefined as never),
												);
											}}
											aria-invalid={isInvalid}
											disabled={isPending || amountLocked}
										/>
										{amountLocked && (
											<FieldDescription>
												Locked because the payer already started paying.
											</FieldDescription>
										)}
										{isInvalid && (
											<FieldError errors={field.state.meta.errors} />
										)}
									</Field>
								);
							}}
						/>

						<form.Field
							name="expiresAt"
							validators={{
								onSubmit: ({ value }) =>
									!unlimited && !value
										? { message: "Pick an expiry or turn on never expires" }
										: undefined,
							}}
							children={(field) => {
								const isInvalid = !field.state.meta.isValid;
								return (
									<Field data-invalid={isInvalid}>
										<FieldLabel htmlFor={field.name}>Link expires</FieldLabel>
										<DateTimePicker
											id={field.name}
											title="Link expires"
											description="The link stops accepting payments at this time."
											value={field.state.value}
											onChange={field.handleChange}
											disabled={isPending || unlimited}
										/>
										<Field orientation="horizontal">
											<Switch
												id="edit-never-expires"
												checked={unlimited}
												onCheckedChange={(checked) => {
													setUnlimited(checked);
													if (checked) field.handleChange(undefined);
												}}
												disabled={isPending}
											/>
											<FieldLabel htmlFor="edit-never-expires">
												Never expires
											</FieldLabel>
										</Field>
										{isInvalid && (
											<FieldError errors={field.state.meta.errors} />
										)}
									</Field>
								);
							}}
						/>
					</FieldGroup>

					<DrawerFooter>
						<Button type="submit" disabled={isPending}>
							{isPending ? <Spinner /> : <PenIcon />}
							Save changes
						</Button>
						<DrawerClose asChild>
							<Button variant="outline" type="button" disabled={isPending}>
								Close
							</Button>
						</DrawerClose>
					</DrawerFooter>
				</form>
			</DrawerInner>
		</DrawerContent>
	);
}
