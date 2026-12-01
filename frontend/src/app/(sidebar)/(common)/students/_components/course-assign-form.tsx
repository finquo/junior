"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
	COURSE_EXPIRY_ITEMS,
	type CourseExpiry,
	CourseExpiryZod,
	getCourseExpiryDate,
} from "backend/config";
import { sileo as toast } from "sileo";
import {
	Currencies,
	type CurrencyCodes,
	CurrencyZod,
	getCountryCurrency,
	getCurrencySymbol,
	resolveDefaultAmount,
} from "utils";
import { z } from "zod";
import { CourseSelector } from "@/components/custom/course-selector";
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
import { api, refetchAPIs } from "@/hooks/api";
import type { GetFormZod } from "@/lib/utils";

const courseFormSchema = z.object({
	courseId: z.string().min(1, "Select a course"),
	expiry: CourseExpiryZod,
	currency: CurrencyZod,
	amount: z.number().int().min(0),
	remaining: z.number().int().min(0),
});

export function CourseAssignForm({
	studentId,
	studentCountry,
	studentCurrency,
}: {
	studentId: string;
	studentCountry?: string | null;
	studentCurrency?: CurrencyCodes | null;
}) {
	const defaultCurrency =
		getCountryCurrency(studentCountry ?? "") ?? studentCurrency ?? "INR";
	const { data: courses = [] } = useQuery(
		api.core.course.list.queryOptions(),
	);

	const assign = useMutation(
		api.core.student.addCourse.mutationOptions({
			onSuccess: () => {
				refetchAPIs([
					api.core.student.listCourses.queryKey({ input: { studentId } }),
				]);
				toast.success({ title: "Course assigned" });
			},
			onError: (error) => {
				toast.error({ title: error.message || "Could not assign course" });
			},
		}),
	);

	const form = useForm({
		defaultValues: {
			expiry: "lifetime",
			currency: defaultCurrency,
			amount: 0,
			remaining: 0,
		} as z.infer<typeof courseFormSchema>,
		validators: {
			onSubmit: courseFormSchema as GetFormZod<typeof courseFormSchema>,
		},
		onSubmit: async ({ value }) => {
			if (value.remaining > value.amount) {
				toast.error({
					title: "Remaining cannot be more than the course amount",
				});
				return;
			}

			await assign.mutateAsync({
				studentId,
				courseId: value.courseId,
				expiresAt: getCourseExpiryDate(value.expiry),
				amount: value.amount,
				remaining: value.remaining,
				currency: value.currency,
			});
			form.reset();
		},
	});

	const selectCourse = (courseId: string) => {
		const course = courses.find((item) => item.id === courseId);
		const amount = course
			? resolveDefaultAmount(course.price, studentCountry)
			: 0;

		form.setFieldValue("amount", amount);
		form.setFieldValue("remaining", amount);
		form.setFieldValue(
			"currency",
			getCountryCurrency(studentCountry ?? "") ?? defaultCurrency,
		);
	};

	return (
		<Card size="sm">
			<CardHeader>
				<CardTitle>Assign a course</CardTitle>
				<CardDescription>
					Lifetime has no expiry. Other plans start from today.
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
							name="courseId"
							children={(field) => (
								<CourseSelector
									id={field.name}
									value={field.state.value}
									onValueChange={(value) => {
										field.handleChange(value);
										selectCourse(value);
									}}
									disabled={assign.isPending}
								/>
							)}
						/>
						<form.Field
							name="expiry"
							children={(field) => (
								<Field>
									<FieldLabel htmlFor={field.name}>Access</FieldLabel>
									<Select
										value={field.state.value}
										onValueChange={(value) =>
											field.handleChange(value as CourseExpiry)
										}
										disabled={assign.isPending}
									>
										<SelectTrigger id={field.name}>
											<SelectValue placeholder="Select access" />
										</SelectTrigger>
										<SelectContent>
											<SelectGroup>
												{COURSE_EXPIRY_ITEMS.map((item) => (
													<SelectItem key={item.value} value={item.value}>
														{item.label}
													</SelectItem>
												))}
											</SelectGroup>
										</SelectContent>
									</Select>
								</Field>
							)}
						/>
						<form.Field
							name="currency"
							children={(field) => (
								<Field>
									<FieldLabel htmlFor={field.name}>Currency</FieldLabel>
									<Select
										items={Currencies}
										value={field.state.value}
										onValueChange={(value) =>
											field.handleChange(value as CurrencyCodes)
										}
										disabled={assign.isPending}
									>
										<SelectTrigger id={field.name} className="w-full">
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
						<form.Subscribe selector={(state) => state.values.currency}>
							{(currency) => (
								<div className="grid grid-cols-2 gap-4">
									<form.Field
										name="amount"
										children={(field) => (
											<Field>
												<FieldLabel htmlFor={field.name}>
													Amount ({getCurrencySymbol(currency)})
												</FieldLabel>
												<Input
													id={field.name}
													name={field.name}
													type="number"
													value={field.state.value}
													onBlur={field.handleBlur}
													onChange={(event) =>
														field.handleChange(Number(event.target.value))
													}
													disabled={assign.isPending}
												/>
												<FieldDescription>
													Total course fee owed by the student
												</FieldDescription>
											</Field>
										)}
									/>
									<form.Field
										name="remaining"
										children={(field) => (
											<Field>
												<FieldLabel htmlFor={field.name}>
													Remaining ({getCurrencySymbol(currency)})
												</FieldLabel>
												<Input
													id={field.name}
													name={field.name}
													type="number"
													value={field.state.value}
													onBlur={field.handleBlur}
													onChange={(event) =>
														field.handleChange(Number(event.target.value))
													}
													disabled={assign.isPending}
												/>
												<FieldDescription>
													Amount still left to pay for this course
												</FieldDescription>
											</Field>
										)}
									/>
								</div>
							)}
						</form.Subscribe>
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
									Assign Course
								</Button>
							)}
						</form.Subscribe>
					</CardFooter>
				</CardContent>
			</form>
		</Card>
	);
}
