"use client";

import { useForm, useStore } from "@tanstack/react-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { AllowedCurrencies, buyerZod, customOrderZod } from "backend/config";
import { LinkIcon } from "lucide-react";
import { useState } from "react";
import { sileo as toast } from "sileo";
import { getCurrencySymbol } from "utils";
import type { z } from "zod";
import { CopyButton } from "@/components/copy";
import { DateTimePicker } from "@/components/custom/date-time-picker";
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
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { api, refetchAPIs } from "@/hooks/api";
import type { GetFormZod } from "@/lib/utils";
import { BuyerCheck } from "./check";
import { CartValue, PaymentItems } from "./items";

export function CustomPaymentForm() {
	const [link, setLink] = useState<string>();
	const [unlimited, setUnlimited] = useState(false);

	const create = useMutation(
		api.core.purchaseOrder.create.mutationOptions({
			onSuccess: (order) => {
				refetchAPIs([api.core.purchaseOrder.list.queryKey({ input: {} })]);
				setLink(order.link);
				toast.success({ title: "Payment link created" });
			},
			onError: (error) => {
				toast.error({ title: error.message || "Failed to create the link" });
			},
		}),
	);

	const form = useForm({
		defaultValues: {
			items: [],
			currency: AllowedCurrencies[0],
		} as unknown as z.infer<typeof customOrderZod>,
		validators: {
			onSubmit: customOrderZod as GetFormZod<typeof customOrderZod>,
		},
		onSubmit: async ({ value }) => {
			await create.mutateAsync(customOrderZod.parse(value));
		},
	});

	const isPending = create.isPending;

	// Check the buyer against the database once the details are valid.
	const email = useStore(form.store, (state) => state.values.email);
	const phoneNumber = useStore(form.store, (state) => state.values.phoneNumber);
	const items = useStore(form.store, (state) => state.values.items);
	const validEmail = buyerZod.shape.email.safeParse(email);
	const validPhone = buyerZod.shape.phoneNumber.safeParse(phoneNumber);
	const { data: check } = useQuery({
		...api.core.purchaseOrder.check.queryOptions({
			input: {
				email: validEmail.data,
				phoneNumber: validPhone.data,
				items,
			},
		}),
		enabled: validEmail.success || validPhone.success,
	});

	return (
		<form
			className="contents"
			noValidate
			onSubmit={(event) => {
				event.preventDefault();
				event.stopPropagation();
				form.handleSubmit();
			}}
		>
			<Card>
				<CardHeader>
					<CardTitle>Buyer details</CardTitle>
					<CardDescription>
						Any detail left empty is filled in by the payer. Filled details
						can't be edited by them.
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
											value={field.state.value ?? ""}
											onBlur={field.handleBlur}
											onChange={(event) =>
												field.handleChange(event.target.value || undefined)
											}
											aria-invalid={isInvalid}
											disabled={isPending}
										/>
										{isInvalid && (
											<FieldError errors={field.state.meta.errors} />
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
											type="email"
											value={field.state.value ?? ""}
											onBlur={field.handleBlur}
											onChange={(event) =>
												field.handleChange(
													event.target.value.toLowerCase() || undefined,
												)
											}
											aria-invalid={isInvalid}
											disabled={isPending}
										/>
										{isInvalid && (
											<FieldError errors={field.state.meta.errors} />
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
										<FieldLabel htmlFor={field.name}>Phone number</FieldLabel>
										<PhoneInput
											id={field.name}
											name={field.name}
											placeholder="Enter phone number"
											value={field.state.value ?? ""}
											onBlur={field.handleBlur}
											onChange={(value) =>
												field.handleChange(value || undefined)
											}
											aria-invalid={isInvalid}
											disabled={isPending}
										/>
										{isInvalid && (
											<FieldError errors={field.state.meta.errors} />
										)}
									</Field>
								);
							}}
						/>
						<BuyerCheck check={check} />
					</FieldGroup>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Cart</CardTitle>
					<CardDescription>Items this payment is for.</CardDescription>
				</CardHeader>
				<CardContent>
					<FieldGroup>
						<form.Field
							name="items"
							children={(field) => (
								<PaymentItems
									currency={form.state.values.currency}
									value={field.state.value}
									onChange={field.handleChange}
									disabled={isPending}
								/>
							)}
						/>
					</FieldGroup>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Value</CardTitle>
					<CardDescription>
						Cart value against the amount you charge.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<FieldGroup>
						<div className="flex w-full flex-col gap-4 md:flex-row">
							<form.Field
								name="amount"
								children={(field) => {
									const isInvalid = !field.state.meta.isValid;
									return (
										<Field data-invalid={isInvalid}>
											<FieldLabel htmlFor={field.name}>
												Total amount (
												{getCurrencySymbol(form.state.values.currency)})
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
												disabled={isPending}
											/>
											<FieldDescription>
												One amount for everything in cart.
											</FieldDescription>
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
										<Field className="w-fit" data-invalid={isInvalid}>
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
													id="never-expires"
													checked={unlimited}
													onCheckedChange={(checked) => {
														setUnlimited(checked);
														if (checked) field.handleChange(undefined);
													}}
													disabled={isPending}
												/>
												<FieldLabel
													className="text-nowrap"
													htmlFor="never-expires"
												>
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
						</div>
						<form.Subscribe
							selector={(state) =>
								[state.values.items, state.values.amount] as const
							}
							children={([items, amount]) => (
								<CartValue
									items={items}
									currency={form.state.values.currency}
									amount={amount}
								/>
							)}
						/>
					</FieldGroup>
				</CardContent>
				<CardFooter className="justify-end">
					<form.Subscribe
						selector={(state) => state.canSubmit}
						children={(canSubmit) => (
							<Button
								type="submit"
								disabled={!canSubmit || isPending || !!check?.staff}
							>
								{isPending && <Spinner />}
								Create link
							</Button>
						)}
					/>
				</CardFooter>
			</Card>
			{link && (
				<Item variant="outline">
					<ItemMedia variant="icon">
						<LinkIcon />
					</ItemMedia>
					<ItemContent>
						<ItemTitle>Payment link</ItemTitle>
						<ItemDescription>{link}</ItemDescription>
					</ItemContent>
					<ItemActions>
						<CopyButton type="button" text={() => link} label="Payment link" />
					</ItemActions>
				</Item>
			)}
		</form>
	);
}
