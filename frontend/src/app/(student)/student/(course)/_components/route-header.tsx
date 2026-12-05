"use client";

import { useQuery } from "@tanstack/react-query";
import { Button } from "design/ui/button";
import { ArrowLeftIcon, ArrowUpRightIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { api } from "@/hooks/api";

export function CourseRouteHeader({
	backHref,
	backLabel,
	openHref,
	openLabel,
}: {
	backHref?: Route;
	backLabel: string;
	openHref?: Route;
	openLabel: string;
}) {
	return (
		<header className="mb-5 flex items-center justify-between gap-2">
			{backHref && (
				<Button
					size="sm"
					variant="neutral"
					nativeButton={false}
					render={<Link href={backHref} />}
				>
					<ArrowLeftIcon />
					{backLabel}
				</Button>
			)}
			{openHref && (
				<Button
					size="sm"
					nativeButton={false}
					render={<Link href={openHref} />}
				>
					<ArrowUpRightIcon />
					{openLabel}
				</Button>
			)}
		</header>
	);
}

export function CourseContextHeader({
	target,
	variant = "course",
}: {
	target: { courseId: string } | { moduleId: string } | { videoId: string };
	variant?: "course" | "modules";
}) {
	const { data } = useQuery(
		api.student.getCourseContext.queryOptions({ input: target }),
	);
	const courseId = data?.courseId;
	const moduleId = data?.moduleId;
	const coursesHref: Route = "/student/courses";
	const courseHref = courseId
		? (`/student/courses/${courseId}` as Route)
		: coursesHref;
	const modulesHref = courseId
		? (`/student/courses/${courseId}/modules` as Route)
		: coursesHref;

	let resolvedBackHref: Route = coursesHref;
	let resolvedBackLabel = "Back to courses";
	let resolvedOpenHref: Route = courseHref;
	let resolvedOpenLabel = "Open course";

	if ("videoId" in target) {
		resolvedBackHref = moduleId
			? (`/student/modules/${moduleId}` as Route)
			: modulesHref;
		resolvedBackLabel = "Back to module";
		resolvedOpenHref = courseHref;
		resolvedOpenLabel = "Open course";
	} else if ("moduleId" in target) {
		resolvedBackHref = modulesHref;
		resolvedBackLabel = "Back to timeline";
		resolvedOpenHref = courseHref;
		resolvedOpenLabel = "Open course";
	} else if (variant === "course") {
		resolvedBackHref = coursesHref;
		resolvedBackLabel = "Back to courses";
		resolvedOpenHref = modulesHref;
		resolvedOpenLabel = "Open modules";
	}

	return (
		<CourseRouteHeader
			backHref={resolvedBackHref}
			backLabel={resolvedBackLabel}
			openHref={resolvedOpenHref}
			openLabel={resolvedOpenLabel}
		/>
	);
}
