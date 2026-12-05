"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { api } from "@/hooks/api";
import { CourseRouteHeader } from "../_components/route-header";
import { findNeighbors } from "./_components/video-neighbors";

export default function Layout({ children }: { children: React.ReactNode }) {
	const id = useParams<{ id: string }>().id;
	const { data: page } = useQuery(
		api.student.getVideoPage.queryOptions({ input: { videoId: id } }),
	);
	const courseId = page?.courseId;
	const { module } = findNeighbors(page?.modules ?? [], id);
	const modulesHref = courseId
		? (`/student/courses/${courseId}/modules` as "/")
		: "/student/courses";
	const moduleHref =
		module && courseId
			? (`/student/modules/${module.id}?courseId=${encodeURIComponent(courseId)}` as "/")
			: modulesHref;

	return (
		<div className="flex flex-col gap-4">
			<CourseRouteHeader
				backHref={moduleHref}
				backLabel={module ? "Back to module" : "Back to modules"}
				openHref={modulesHref}
				openLabel="Course modules"
			/>
			{children}
		</div>
	);
}
