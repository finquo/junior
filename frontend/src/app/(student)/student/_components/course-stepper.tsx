"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/hooks/api";
import { ProgressStepper } from "../../_components/progress-stepper";

export function CourseStepper({
	courseId,
	videoId,
}: {
	courseId: string;
	videoId?: string;
}) {
	const { data: modules } = useQuery(
		api.student.getCourseVideoGroups.queryOptions({ input: { courseId } }),
	);

	if (!modules?.length) return null;

	const videos = modules.flatMap((module) =>
		module.videos.map((video) => ({ module, video })),
	);
	const current =
		videos.find(({ video }) => video.id === videoId) ??
		videos.find(({ video }) => video.status !== "watched");

	if (videos.length === 0) return null;

	const step = current
		? Number(`${current.module.position}.${current.video.position}`)
		: modules.length + 1;
	const steps = modules.map((module) => ({
		title: `Module ${module.position}: ${module.name}`,
	}));

	return (
		<ProgressStepper steps={steps} value={step} ariaLabel="Course progress" />
	);
}
