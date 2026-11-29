"use client";

import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import {
	COURSE_EXPIRY_ITEMS,
	type CourseExpiry,
	CourseExpiryZod,
	getCourseExpiryDate,
} from "backend/config";
import { Trash2Icon } from "lucide-react";
import { sileo as toast } from "sileo";
import { z } from "zod";
import { CourseSelector } from "@/components/custom/course-selector";
import { Badge } from "@/components/ui/badge";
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
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemTitle,
} from "@/components/ui/item";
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
import { LoadQuery } from "@/hooks/load";
import type { API_Returns } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { GetFormZod } from "@/lib/utils";

type StudentCourse = API_Returns["core"]["student"]["listCourses"][number];

const courseFormSchema = z.object({
	courseId: z.string().min(1, "Select a course"),
	expiry: CourseExpiryZod,
});

export function StudentCourses({ studentId }: { studentId: string }) {
	const invalidate = () =>
		refetchAPIs([
			api.core.student.listCourses.queryKey({ input: { studentId } }),
		]);

	const assign = useMutation(
		api.core.student.addCourse.mutationOptions({
			onSuccess: () => {
				invalidate();
				toast.success({ title: "Course assigned" });
			},
			onError: (error) => {
				toast.error({ title: error.message || "Could not assign course" });
			},
		}),
	);
	const remove = useMutation(
		api.core.student.removeCourse.mutationOptions({
			onSuccess: () => {
				invalidate();
				toast.success({ title: "Course removed" });
			},
			onError: (error) => {
				toast.error({ title: error.message || "Could not remove course" });
			},
		}),
	);

	const form = useForm({
		defaultValues: {
			expiry: "lifetime",
		} as z.infer<typeof courseFormSchema>,
		validators: {
			onSubmit: courseFormSchema as GetFormZod<typeof courseFormSchema>,
		},
		onSubmit: async ({ value }) => {
			await assign.mutateAsync({
				studentId,
				courseId: value.courseId,
				expiresAt: getCourseExpiryDate(value.expiry),
			});
			form.reset();
		},
	});

	return (
		<LoadQuery
			label="Student courses"
			api={api.core.student.listCourses.queryOptions({
				input: { studentId },
			})}
		>
			{(courses) => (
				<>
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
												onValueChange={field.handleChange}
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

					<Card size="sm">
						<CardHeader>
							<CardTitle>Assigned courses</CardTitle>
							<CardDescription>
								Expired courses stay visible to the student but cannot be
								played.
							</CardDescription>
						</CardHeader>
						<CardContent>
							{courses.length === 0 ? (
								<Empty>
									<EmptyHeader>
										<EmptyTitle>No courses assigned</EmptyTitle>
										<EmptyDescription>
											Assign a course using the form above.
										</EmptyDescription>
									</EmptyHeader>
								</Empty>
							) : (
								<ItemGroup>
									{courses.map((course: StudentCourse) => (
										<Item key={course.id} variant="outline">
											<ItemContent>
												<ItemTitle>{course.name}</ItemTitle>
												<ItemDescription>
													{course.expiresAt
														? formatDate(course.expiresAt, {
																month: "short",
																day: "numeric",
																year: "numeric",
															})
														: "Lifetime access"}
												</ItemDescription>
											</ItemContent>
											<ItemActions>
												<Badge
													variant={course.isExpired ? "destructive" : "success"}
												>
													{course.isExpired ? "Expired" : "Active"}
												</Badge>
												<Button
													variant="ghost"
													size="icon-sm"
													disabled={remove.isPending}
													aria-label={`Remove ${course.name}`}
													onClick={() =>
														remove.mutate({
															studentId,
															courseId: course.courseId,
														})
													}
												>
													<Trash2Icon />
												</Button>
											</ItemActions>
										</Item>
									))}
								</ItemGroup>
							)}
						</CardContent>
					</Card>
				</>
			)}
		</LoadQuery>
	);
}
