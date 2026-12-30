"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { COUPON_ASSET_MAX_SIZE, couponZod } from "backend/config";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { sileo as toast } from "sileo";
import type { z } from "zod";
import { DateTimePicker } from "@/components/custom/date-time-picker";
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
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { api, refetchAPIs } from "@/hooks/api";
import { formatBytes } from "@/hooks/use-file-upload";
import type { API_Returns } from "@/lib/api";
import type { GetFormZod } from "@/lib/utils";
import { CouponAssets } from "./assets";

type Coupon = API_Returns["core"]["coupon"]["get"];

const digits = (value: string) => value.replace(/\D/g, "");

/** Creates a coupon, or edits one when `coupon` is given. */
export function CouponForm({ coupon }: { coupon?: Coupon }) {
	const router = useRouter();
	const [unlimitedUses, setUnlimitedUses] = useState(
		!coupon || coupon.maxUses === null,
	);
	const [unlimitedPerUser, setUnlimitedPerUser] = useState(
		!coupon || coupon.maxUsesPerUser === null,
	);
	const [neverExpires, setNeverExpires] = useState(!coupon?.expiresAt);

	const onSuccess = () => {
		refetchAPIs([api.core.coupon.list.queryKey()]);
		toast.success({ title: coupon ? "Coupon saved" : "Coupon created" });
		router.push("/coupons" as "/");
	};
	const onError = (error: Error) => {
		toast.error({ title: error.message || "Failed to save the coupon" });
	};

	const create = useMutation(
		api.core.coupon.create.mutationOptions({ onSuccess, onError }),
	);
	const update = useMutation(
		api.core.coupon.update.mutationOptions({ onSuccess, onError }),
	);

	const form = useForm({
		defaultValues: {
			code: coupon?.code ?? "",
			percentage: coupon?.percentage,
			active: coupon?.active ?? true,
			expiresAt: coupon?.expiresAt ?? undefined,
			maxUses: coupon?.maxUses ?? undefined,
			maxUsesPerUser: coupon?.maxUsesPerUser ?? undefined,
			title: coupon?.title ?? undefined,
			description: coupon?.description ?? undefined,
			assets: coupon?.assets ?? [],
		} as unknown as z.infer<typeof couponZod>,
		validators: {
			onSubmit: couponZod as GetFormZod<typeof couponZod>,
		},
		onSubmit: async ({ value }) => {
			const parsed = couponZod.parse(value);
			if (coupon) await update.mutateAsync({ id: coupon.id, ...parsed });
			else await create.mutateAsync(parsed);
		},
	});

	const isPending = create.isPending || update.isPending;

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
					<CardTitle>Coupon</CardTitle>
					<CardDescription>
						Percentage off course purchases, never programs. Use 0 for a coupon
						that only sends files. It doesn't stack with the bundle discount:
						the bigger one applies.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<FieldGroup>
						<form.Field
							name="code"
							children={(field) => {
								const isInvalid = !field.state.meta.isValid;
								return (
									<Field data-invalid={isInvalid}>
										<FieldLabel htmlFor={field.name}>Code</FieldLabel>
										<Input
											id={field.name}
											value={field.state.value}
											onBlur={field.handleBlur}
											onChange={(event) =>
												field.handleChange(event.target.value.toUpperCase())
											}
											placeholder="WELCOME10"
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
							name="percentage"
							validators={{
								onChange: ({ value }) =>
									value >= 100
										? { message: "Discount must be below 100%" }
										: undefined,
								onSubmit: ({ value }) =>
									value >= 100
										? { message: "Discount must be below 100%" }
										: undefined,
							}}
							children={(field) => {
								const isInvalid = !field.state.meta.isValid;
								return (
									<Field data-invalid={isInvalid}>
										<FieldLabel htmlFor={field.name}>Discount %</FieldLabel>
										<Input
											id={field.name}
											inputMode="numeric"
											value={field.state.value ?? ""}
											onBlur={field.handleBlur}
											onChange={(event) => {
												const value = digits(event.target.value);
												field.handleChange(
													value ? Number(value) : (undefined as never),
												);
											}}
											placeholder="10"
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
							name="title"
							children={(field) => (
								<Field>
									<FieldLabel htmlFor={field.name}>Title</FieldLabel>
									<Input
										id={field.name}
										value={field.state.value ?? ""}
										onBlur={field.handleBlur}
										onChange={(event) =>
											field.handleChange(event.target.value || undefined)
										}
										placeholder="Welcome kit"
										disabled={isPending}
									/>
								</Field>
							)}
						/>
						<form.Field
							name="description"
							children={(field) => (
								<Field>
									<FieldLabel htmlFor={field.name}>Description</FieldLabel>
									<Textarea
										id={field.name}
										value={field.state.value ?? ""}
										onBlur={field.handleBlur}
										onChange={(event) =>
											field.handleChange(event.target.value || undefined)
										}
										disabled={isPending}
									/>
								</Field>
							)}
						/>
						<div className="grid gap-4 md:grid-cols-2">
							<form.Field
								name="maxUses"
								validators={{
									onSubmit: ({ value }) =>
										!unlimitedUses && !value
											? "Enter a number or turn on unlimited"
											: undefined,
								}}
								children={(field) => {
									const isInvalid = !field.state.meta.isValid;
									return (
										<Field data-invalid={isInvalid}>
											<FieldLabel htmlFor={field.name}>Total uses</FieldLabel>
											<Input
												id={field.name}
												inputMode="numeric"
												value={field.state.value ?? ""}
												onBlur={field.handleBlur}
												onChange={(event) => {
													const value = digits(event.target.value);
													field.handleChange(value ? Number(value) : undefined);
												}}
												placeholder="100"
												aria-invalid={isInvalid}
												disabled={isPending || unlimitedUses}
											/>
											<Field orientation="horizontal">
												<Switch
													id={`${field.name}-unlimited`}
													checked={unlimitedUses}
													onCheckedChange={(checked) => {
														setUnlimitedUses(checked);
														if (checked) field.handleChange(undefined);
													}}
													disabled={isPending}
												/>
												<FieldLabel htmlFor={`${field.name}-unlimited`}>
													Unlimited
												</FieldLabel>
											</Field>
											<FieldDescription>
												Paid orders across everyone.
											</FieldDescription>
											{isInvalid && (
												<FieldError
													errors={field.state.meta.errors.map((error) => ({
														message:
															typeof error === "string"
																? error
																: error?.message,
													}))}
												/>
											)}
										</Field>
									);
								}}
							/>
							<form.Field
								name="maxUsesPerUser"
								validators={{
									onSubmit: ({ value }) =>
										!unlimitedPerUser && !value
											? "Enter a number or turn on unlimited"
											: undefined,
								}}
								children={(field) => {
									const isInvalid = !field.state.meta.isValid;
									return (
										<Field data-invalid={isInvalid}>
											<FieldLabel htmlFor={field.name}>
												Uses per buyer
											</FieldLabel>

											<Input
												id={field.name}
												inputMode="numeric"
												value={field.state.value ?? ""}
												onBlur={field.handleBlur}
												onChange={(event) => {
													const value = digits(event.target.value);
													field.handleChange(value ? Number(value) : undefined);
												}}
												placeholder="1"
												aria-invalid={isInvalid}
												disabled={isPending || unlimitedPerUser}
											/>
											<Field orientation="horizontal">
												<Switch
													id={`${field.name}-unlimited`}
													checked={unlimitedPerUser}
													onCheckedChange={(checked) => {
														setUnlimitedPerUser(checked);
														if (checked) field.handleChange(undefined);
													}}
													disabled={isPending}
												/>
												<FieldLabel htmlFor={`${field.name}-unlimited`}>
													Unlimited
												</FieldLabel>
											</Field>

											<FieldDescription>
												Counted by email or phone number.
											</FieldDescription>
											{isInvalid && (
												<FieldError
													errors={field.state.meta.errors.map((error) => ({
														message:
															typeof error === "string"
																? error
																: error?.message,
													}))}
												/>
											)}
										</Field>
									);
								}}
							/>
						</div>
						<div className="grid gap-4 md:grid-cols-2">
							<form.Field
								name="expiresAt"
								validators={{
									onSubmit: ({ value }) =>
										!neverExpires && !value
											? "Pick a date or turn on never expires"
											: undefined,
								}}
								children={(field) => {
									const isInvalid = !field.state.meta.isValid;
									return (
										<Field data-invalid={isInvalid}>
											<FieldLabel htmlFor={field.name}>Code expires</FieldLabel>

											<DateTimePicker
												id={field.name}
												title="Code expires"
												description="The code stops working at this time."
												value={field.state.value ?? undefined}
												onChange={field.handleChange}
												disabled={isPending || neverExpires}
											/>
											<Field orientation="horizontal">
												<Switch
													id={`${field.name}-never`}
													checked={neverExpires}
													onCheckedChange={(checked) => {
														setNeverExpires(checked);
														if (checked) field.handleChange(undefined);
													}}
													disabled={isPending}
												/>
												<FieldLabel htmlFor={`${field.name}-never`}>
													Never expires
												</FieldLabel>
											</Field>

											{isInvalid && (
												<FieldError
													errors={field.state.meta.errors.map((error) => ({
														message:
															typeof error === "string"
																? error
																: error?.message,
													}))}
												/>
											)}
										</Field>
									);
								}}
							/>
							<form.Field
								name="active"
								children={(field) => (
									<Field>
										<FieldLabel htmlFor={field.name}>Status</FieldLabel>
										<div className="flex h-9 items-center gap-3">
											<Switch
												id={field.name}
												checked={field.state.value}
												onCheckedChange={field.handleChange}
												disabled={isPending}
											/>
											<FieldLabel htmlFor={field.name}>Active</FieldLabel>
										</div>
									</Field>
								)}
							/>
						</div>
					</FieldGroup>
				</CardContent>
				<CardFooter>
					<Button type="submit" disabled={isPending}>
						{(create.isPending || update.isPending) && <Spinner />}
						{coupon ? "Save coupon" : "Create coupon"}
					</Button>
				</CardFooter>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Files for the buyer</CardTitle>
					<CardDescription>
						Optional. After a paid order with this code, all files are attached
						to the purchase email and sent on WhatsApp (up to{" "}
						{formatBytes(COUPON_ASSET_MAX_SIZE)} total).
					</CardDescription>
				</CardHeader>
				<CardContent>
					<FieldGroup>
						<form.Field
							name="assets"
							children={(field) => {
								const isInvalid = !field.state.meta.isValid;
								return (
									<Field data-invalid={isInvalid}>
										<FieldLabel>Files</FieldLabel>
										<CouponAssets
											value={field.state.value}
											onChange={field.handleChange}
											disabled={isPending}
										/>
										{isInvalid && (
											<FieldError errors={field.state.meta.errors} />
										)}
									</Field>
								);
							}}
						/>
					</FieldGroup>
				</CardContent>
			</Card>
		</form>
	);
}
