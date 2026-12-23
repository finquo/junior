"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { GraduationCapIcon, Trash2Icon } from "lucide-react";
import { sileo as toast } from "sileo";
import {
	formatDateTime,
	getCountryCurrency,
	getCurrencySymbol,
	resolveDefaultAmount,
} from "utils";
import { z } from "zod";
import { ProgramLink } from "@/components/program";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import {
	Field,
	FieldDescription,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
	Item,
	ItemContent,
	ItemDescription,
	ItemTitle,
} from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import type { GetFormZod } from "@/lib/utils";
import { ProgramSelector } from "./selector";
import { StartAtPicker } from "./start-at-picker";

type StudentData = NonNullable<API_Returns["core"]["student"]["get"]>;

const programFormSchema = z.object({
	program: z.string().min(1, "Select a program"),
	amount: z.number().int().min(0),
	remaining: z.number().int().min(0),
	startAt: z.date().nullable(),
});

export function StudentProgram({ student }: { student: StudentData }) {
	const studentCurrency =
		student.currency ??
		(student.country ? getCountryCurrency(student.country) : undefined);
	const currencySymbol = studentCurrency
		? `(${getCurrencySymbol(studentCurrency)})`
		: "";
	const invalidate = () =>
		refetchAPIs([
			api.core.student.get.queryKey({ input: { id: student.id } }),
			api.core.student.getCurriculum.queryKey({ input: { id: student.id } }),
		]);

	const assign = useMutation(
		api.core.student.assignProgram.mutationOptions({
			onSuccess: () => {
				invalidate();
				form.reset();
				toast.success({ title: "Program assigned" });
			},
			onError: (error) => {
				toast.error({ title: error.message || "Could not assign program" });
			},
		}),
	);
	const remove = useMutation(
		api.core.student.update.mutationOptions({
			onSuccess: () => {
				invalidate();
				toast.success({ title: "Program removed" });
			},
			onError: (error) => {
				toast.error({ title: error.message || "Could not remove program" });
			},
		}),
	);

	const form = useForm({
		defaultValues: {
			program: student.program ?? undefined,
			startAt: student.startAt,
			amount: student.amount,
			remaining: student.remaining,
		} as z.infer<typeof programFormSchema>,
		validators: {
			onSubmit: programFormSchema as GetFormZod<typeof programFormSchema>,
		},
		onSubmit: async ({ value }) => {
			await assign.mutateAsync({
				id: student.id,
				program: value.program,
				amount: value.amount,
				remaining: value.remaining,
				startAt: value.startAt,
			});
		},
	});

	return (
		<>
			<Card size="sm">
				<CardHeader>
					<CardTitle>Assigned program</CardTitle>
					<CardDescription>
						The program defines this student's lessons and fee.
					</CardDescription>
					{student.program && (
						<CardAction>
							<AlertDialog>
								<AlertDialogTrigger asChild>
									<Button
										variant="outline"
										size="sm"
										disabled={remove.isPending}
									>
										{remove.isPending ? <Spinner /> : <Trash2Icon />}
										Remove
									</Button>
								</AlertDialogTrigger>
								<AlertDialogContent>
									<AlertDialogHeader>
										<AlertDialogTitle>Remove program?</AlertDialogTitle>
										<AlertDialogDescription>
											This removes{" "}
											{student.programInfo?.name ?? "the assigned program"} from
											this student. The current fee stays unchanged.
										</AlertDialogDescription>
									</AlertDialogHeader>
									<AlertDialogFooter>
										<AlertDialogCancel>Cancel</AlertDialogCancel>
										<AlertDialogAction
											variant="destructive"
											disabled={remove.isPending}
											onClick={() =>
												remove.mutate({ id: student.id, program: null })
											}
										>
											{remove.isPending ? <Spinner /> : <Trash2Icon />}
											Remove
										</AlertDialogAction>
									</AlertDialogFooter>
								</AlertDialogContent>
							</AlertDialog>
						</CardAction>
					)}
				</CardHeader>
				<CardContent>
					{student.program ? (
						<Item variant="outline">
							<ItemContent>
								<ItemTitle>Program</ItemTitle>
								<ProgramLink
									id={student.program}
									name={student.programInfo?.name}
								/>
							</ItemContent>
							{student.startAt && (
								<ItemContent>
									<ItemTitle>First lesson</ItemTitle>
									<ItemDescription>
										{formatDateTime(student.startAt)}
									</ItemDescription>
								</ItemContent>
							)}
						</Item>
					) : (
						<Empty>
							<EmptyHeader>
								<EmptyMedia variant="icon">
									<GraduationCapIcon />
								</EmptyMedia>
								<EmptyTitle>No program assigned</EmptyTitle>
								<EmptyDescription>
									Assign a program using the form below.
								</EmptyDescription>
							</EmptyHeader>
						</Empty>
					)}
				</CardContent>
			</Card>

			<Card size="sm">
				<CardHeader>
					<CardTitle>Assign a program</CardTitle>
					<CardDescription>
						Assigning a program updates the student's lessons and fee.
					</CardDescription>
				</CardHeader>
				<form
					onSubmit={(event) => {
						event.preventDefault();
						event.stopPropagation();
						form.handleSubmit();
					}}
				>
					<CardContent>
						<FieldGroup>
							<form.Field
								name="program"
								children={(field) => (
									<ProgramSelector
										id={field.name}
										value={field.state.value}
										onValueChange={field.handleChange}
										onSelect={(program) => {
											const price = resolveDefaultAmount(
												program.price,
												studentCurrency,
											);
											if (price !== undefined) {
												form.setFieldValue("amount", price);
												form.setFieldValue("remaining", price);
											}
										}}
										disabled={assign.isPending}
									/>
								)}
							/>
							<div className="grid grid-cols-2 gap-4">
								<form.Field
									name="amount"
									children={(field) => (
										<Field>
											<FieldLabel htmlFor={field.name}>
												Amount {currencySymbol}
											</FieldLabel>
											<Input
												id={field.name}
												name={field.name}
												type="number"
												value={field.state.value ?? ""}
												onBlur={field.handleBlur}
												onChange={(e) => {
													const amount =
														e.target.value === "" ? 0 : Number(e.target.value);
													field.handleChange(amount);
													// A fresh assignment owes the full amount; only payments change it later.
													if (!student.program)
														form.setFieldValue("remaining", amount);
												}}
												disabled={assign.isPending}
											/>
											<FieldDescription>
												Total program fee owed by the student
											</FieldDescription>
										</Field>
									)}
								/>
								<form.Field
									name="remaining"
									children={(field) => (
										<Field>
											<FieldLabel htmlFor={field.name}>
												Remaining {currencySymbol}
											</FieldLabel>
											<Input
												id={field.name}
												name={field.name}
												type="number"
												value={field.state.value ?? ""}
												readOnly
												aria-disabled
												className="cursor-not-allowed opacity-50"
												onClick={() =>
													toast.info({ title: "Go to payment for recording" })
												}
											/>
											<FieldDescription>
												Amount still left to pay. Changes only when a payment is
												recorded.
											</FieldDescription>
										</Field>
									)}
								/>
							</div>
							<form.Field
								name="startAt"
								children={(field) => (
									<StartAtPicker
										value={field.state.value}
										onChange={field.handleChange}
										disabled={assign.isPending}
									/>
								)}
							/>
						</FieldGroup>
						<CardFooter>
							<form.Subscribe
								selector={(state) => [state.canSubmit, state.isDirty]}
							>
								{([canSubmit, isDirty]) => (
									<Button
										type="submit"
										disabled={!canSubmit || !isDirty || assign.isPending}
									>
										{assign.isPending ? <Spinner /> : null}
										{student.program ? "Save Changes" : "Assign Program"}
									</Button>
								)}
							</form.Subscribe>
						</CardFooter>
					</CardContent>
				</form>
			</Card>
		</>
	);
}
