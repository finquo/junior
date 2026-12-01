"use client";

import { useMutation } from "@tanstack/react-query";
import { sileo as toast } from "sileo";
import type { CurrencyCodes } from "utils";
import { api, refetchAPIs } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";
import { AssignedCourses } from "./assigned-courses";
import { CourseAssignForm } from "./course-assign-form";

export function StudentCourses({
	studentId,
	studentCountry,
	studentCurrency,
}: {
	studentId: string;
	studentCountry?: string | null;
	studentCurrency?: CurrencyCodes | null;
}) {
	const remove = useMutation(
		api.core.student.removeCourse.mutationOptions({
			onSuccess: () => {
				refetchAPIs([
					api.core.student.listCourses.queryKey({ input: { studentId } }),
				]);
				toast.success({ title: "Course removed" });
			},
			onError: (error) => {
				toast.error({ title: error.message || "Could not remove course" });
			},
		}),
	);

	const onRemove = (courseId: string) => remove.mutate({ studentId, courseId });

	return (
		<>
			<CourseAssignForm
				studentId={studentId}
				studentCountry={studentCountry}
				studentCurrency={studentCurrency}
			/>

			<LoadQuery
				label="Student courses"
				api={api.core.student.listCourses.queryOptions({
					input: { studentId },
				})}
				empty={() => (
					<AssignedCourses
						courses={[]}
						isRemoving={remove.isPending}
						onRemove={onRemove}
					/>
				)}
			>
				{(assigned) => (
					<AssignedCourses
						courses={assigned}
						isRemoving={remove.isPending}
						onRemove={onRemove}
					/>
				)}
			</LoadQuery>
		</>
	);
}
