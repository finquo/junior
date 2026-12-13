"use client";

import { useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import { Button } from "design/ui/button";
import { ArrowLeftIcon, ArrowUpRightIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/hooks/api";

function getOpenLink({
	pathname,
	target,
	coursesHref,
	courseHref,
	moduleHref,
}: {
	pathname: string;
	target: { courseId: string } | { moduleId: string } | { videoId: string };
	coursesHref: Route;
	courseHref: Route;
	moduleHref: Route;
}): { href: Route; label: string } {
	if (pathname.endsWith("/quiz")) {
		return { href: moduleHref, label: "Open module" };
	}
	if ("videoId" in target) {
		return { href: moduleHref, label: "Open module" };
	}
	if ("moduleId" in target) {
		return { href: courseHref, label: "Course home" };
	}
	return { href: coursesHref, label: "All courses" };
}

export function CourseContextHeader({
	target,
	className,
}: {
	target: { courseId: string } | { moduleId: string } | { videoId: string };
	className?: string;
}) {
	const router = useRouter();
	const pathname = usePathname();
	const { data } = useQuery(
		api.student.getCourseContext.queryOptions({ input: target }),
	);
	const courseId = data?.courseId;
	const moduleId =
		data?.moduleId ?? ("moduleId" in target ? target.moduleId : undefined);

	const coursesHref: Route = "/student/courses";
	const courseHref = courseId
		? (`/student/courses/${courseId}` as Route)
		: coursesHref;
	const moduleHref = moduleId
		? (`/student/modules/${moduleId}` as Route)
		: courseHref;

	const openLink = getOpenLink({
		pathname,
		target,
		coursesHref,
		courseHref,
		moduleHref,
	});

	const handleBack = () => {
		if (window.history.length > 1) {
			router.back();
			return;
		}
		router.push(openLink.href);
	};

	return (
		<header
			className={cn("mb-5 flex items-center justify-between gap-2", className)}
		>
			<Button size="sm" variant="neutral" onClick={handleBack}>
				<ArrowLeftIcon />
				Back
			</Button>
			<Button
				size="sm"
				nativeButton={false}
				render={<Link href={openLink.href} />}
			>
				<ArrowUpRightIcon />
				{openLink.label}
			</Button>
		</header>
	);
}
