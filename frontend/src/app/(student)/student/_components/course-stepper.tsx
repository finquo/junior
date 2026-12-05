"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/hooks/api";
import type { API_Params } from "@/lib/api";
import { ProgressStepper } from "../../_components/progress-stepper";

export function CourseStepper({
	input,
}: {
	input: API_Params["student"]["getCourseStepper"];
}) {
	const { data } = useQuery(
		api.student.getCourseStepper.queryOptions({ input }),
	);

	if (!data) return null;

	const steps = data.modules.map((module) => ({
		title: `Module ${module.position}: ${module.name}`,
	}));

	return (
		<ProgressStepper
			steps={steps}
			value={data.value}
			ariaLabel="Course progress"
		/>
	);
}
