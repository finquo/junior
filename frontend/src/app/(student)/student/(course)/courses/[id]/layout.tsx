"use client";

import { useParams, useSelectedLayoutSegment } from "next/navigation";
import { CourseStepper } from "../../../_components/course-stepper";
import { CourseRouteHeader } from "../../_components/route-header";

export default function Layout({ children }: { children: React.ReactNode }) {
	const id = useParams<{ id: string }>().id;
	const segment = useSelectedLayoutSegment();
	const courseHref = `/student/courses/${id}` as "/";
	const modulesHref = `/student/courses/${id}/modules` as "/";

	return (
		<div className="flex flex-col gap-4">
			{segment === null && (
				<CourseRouteHeader
					backHref="/student/courses"
					backLabel="Back to courses"
					openHref={modulesHref}
					openLabel="Course modules"
				/>
			)}
			{segment === "modules" && (
				<CourseRouteHeader
					backHref={courseHref}
					backLabel="Back to course"
					openHref="/student/courses"
					openLabel="All courses"
				/>
			)}
			<CourseStepper input={{ courseId: id }} />
			{children}
		</div>
	);
}
