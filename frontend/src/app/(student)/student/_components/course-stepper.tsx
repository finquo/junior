"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/hooks/api";
import type { API_Params } from "@/lib/api";
import { SegmentProgress } from "../../_components/segment-progress";

export function CourseStepper({
	input,
}: {
	input: API_Params["student"]["getCourseStepper"];
}) {
	const { data } = useQuery(
		api.student.getCourseStepper.queryOptions({ input }),
	);

	return (
		<SegmentProgress
			segments={
				data?.modules.map((module) => module.videoCount) ?? Array(7).fill(5)
			}
			progress={data?.value ?? 0}
			ariaLabel="Course progress"
		/>
	);
}
