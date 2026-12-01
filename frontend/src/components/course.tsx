"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/hooks/api";

function CourseLinkContent({
	id,
	name,
}: {
	id: string;
	name?: string | null;
}) {
	const { data, isPending } = useQuery({
		...api.core.course.get.queryOptions({ input: { id } }),
		enabled: !name,
	});

	if (!name && isPending) {
		return <Skeleton className="h-6 w-28" />;
	}

	return (
		<Button variant="outline" size="sm" asChild>
			<Link href={`/courses/${id}` as "/"}>{name ?? data?.name ?? id}</Link>
		</Button>
	);
}

export function CourseLink({
	id,
	name,
	placeholder,
}: {
	id?: string | null;
	name?: string | null;
	placeholder?: ReactNode;
}) {
	if (!id) return <>{placeholder ?? null}</>;
	return <CourseLinkContent id={id} name={name} />;
}
