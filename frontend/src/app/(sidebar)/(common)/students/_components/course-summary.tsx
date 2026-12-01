"use client";

import { useQuery } from "@tanstack/react-query";
import { LayersIcon } from "lucide-react";
import { BadgeGroup } from "@/components/custom/badge-group";
import { Badge } from "@/components/ui/badge";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/hooks/api";

export function StudentCourseSummary({ studentId }: { studentId: string }) {
	const { data = [], isPending } = useQuery(
		api.core.student.listCourses.queryOptions({ input: { studentId } }),
	);

	const hasCourses = data.length > 0;

	return (
		<Item variant="muted">
			<ItemMedia variant="icon">
				<LayersIcon />
			</ItemMedia>
			<ItemContent>
				<ItemTitle>Courses</ItemTitle>
				{isPending && <Skeleton className="h-4 w-24" />}
				{!isPending && !hasCourses && (
					<ItemDescription>No courses assigned</ItemDescription>
				)}
			</ItemContent>
			{!isPending && hasCourses && (
				<ItemActions>
					<BadgeGroup>
						{data.map((course) => (
							<Badge key={course.id} variant="secondary">
								{course.name}
							</Badge>
						))}
					</BadgeGroup>
				</ItemActions>
			)}
		</Item>
	);
}
