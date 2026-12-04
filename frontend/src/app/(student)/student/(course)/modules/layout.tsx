"use client";

import { useSearchParams } from "next/navigation";
import { CourseRouteHeader } from "../_components/route-header";

export default function Layout({ children }: { children: React.ReactNode }) {
	const courseId = useSearchParams().get("courseId");
	const modulesHref = courseId
		? (`/student/courses/${courseId}/modules` as "/")
		: "/student/courses";
	const courseHref = courseId
		? (`/student/courses/${courseId}` as "/")
		: modulesHref;

	return (
		<div className="flex flex-col gap-4">
			<CourseRouteHeader
				backHref={modulesHref}
				backLabel="Back to timeline"
				openHref={courseHref}
				openLabel="Open course"
			/>
			{children}
		</div>
	);
}
