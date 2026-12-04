"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams, useSearchParams } from "next/navigation";
import { api } from "@/hooks/api";
import { CourseRouteHeader } from "../_components/route-header";

export default function Layout({ children }: { children: React.ReactNode }) {
	const id = useParams<{ id: string }>().id;
	const courseId = useSearchParams().get("courseId");
	const { data: modules = [] } = useQuery(
		api.student.getCourseVideoGroups.queryOptions({
			input: { courseId: courseId ?? "" },
			enabled: Boolean(courseId),
		}),
	);
	const module = modules.find((item) =>
		item.videos.some((video) => video.id === id),
	);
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
