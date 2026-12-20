"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import { HandCoinsIcon } from "lucide-react";
import { useState } from "react";
import { sileo as toast } from "sileo";
import {
	Currencies,
	type CurrencyCodes,
	CurrencyZod,
	getCurrencySymbol,
} from "utils";
import z from "zod";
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
			currency: "INR" as CurrencyCodes,
			amount: 0,
			remaining: 0,
		} as z.infer<typeof formSchema>,
		validators: {
			onSubmit: formSchema as GetFormZod<typeof formSchema>,
		},
		onSubmit: async ({ value }) => {
			if (value.remaining > value.amount) {
				toast.error({
					title: "Remaining cannot be more than the course amount",
				});
				return;
			}

			await updatePayment.mutateAsync({
				studentId: value.studentId,
				courseId: value.courseId,
				currency: value.currency,
				amount: value.amount,
				remaining: value.remaining,
			});
		},
	});

	const selectCourse = (courseId: string) => {
		form.setFieldValue("courseId", courseId);
		const selected = courses.find((item) => item.courseId === courseId);
		if (!selected) return;
		form.setFieldValue("amount", selected.amount);
		form.setFieldValue("remaining", selected.remaining);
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

				<form.Field
					name="currency"
					children={(field) => (
						<Field>
							<FieldLabel htmlFor="currency">Currency</FieldLabel>
							<Select
								items={Currencies}
								value={field.state.value}
								onValueChange={(next) =>
									next && field.handleChange(next as CurrencyCodes)
								}
								disabled={isPending}
							>
								<SelectTrigger id="currency" className="w-full min-w-[200px]">
									<SelectValue placeholder="Select currency" />
								</SelectTrigger>
								<SelectContent>
									<SelectGroup>
										{Object.entries(Currencies).map(([code, name]) => (
											<SelectItem key={code} value={code}>
												{name}
											</SelectItem>
										))}
									</SelectGroup>
								</SelectContent>
							</Select>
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
												onChange={(e) =>
													field.handleChange(Number(e.target.value) || 0)
												}
												disabled={isPending}
											/>
											<FieldDescription>
												Total fee for this student's course.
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
											<Input
												id="remaining"
												type="number"
												min={0}
												value={field.state.value}
												onBlur={field.handleBlur}
												onChange={(e) =>
													field.handleChange(Number(e.target.value) || 0)
												}
												disabled={isPending}
											/>
											<FieldDescription>
												Remaining balance to be paid (0 means fully paid).
											</FieldDescription>
											<FieldError errors={field.state.meta.errors} />
										</Field>
									)}
								/>
							</>
						);
					}}
				/>

				<form.Subscribe
					selector={(s) => [s.canSubmit, s.values.courseId] as const}
					children={([canSubmit, courseId]) => (
						<Button type="submit" disabled={!canSubmit || !courseId || isPending}>
							{isPending ? <Spinner /> : <HandCoinsIcon />}
							Save Course Fee
						</Button>
					)}
				/>
			</FieldGroup>
		</form>
	);
}
