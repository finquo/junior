"use client";

import { Trash2Icon } from "lucide-react";
import { getCurrencySymbol } from "utils";
import { BadgeGroup } from "@/components/custom/badge-group";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from "@/components/ui/empty";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemTitle,
} from "@/components/ui/item";
import type { API_Returns } from "@/lib/api";
import { formatDate } from "@/lib/format";

type StudentCourse = API_Returns["core"]["student"]["listCourses"][number];

export function AssignedCourses({
	courses,
	isRemoving,
	onRemove,
}: {
	courses: StudentCourse[];
	isRemoving: boolean;
	onRemove: (courseId: string) => void;
}) {
	return (
		<Card size="sm">
			<CardHeader>
				<CardTitle>Assigned courses</CardTitle>
				<CardDescription>
					Expired courses stay visible to the student but cannot be played.
				</CardDescription>
			</CardHeader>
			<CardContent>
				{courses.length === 0 ? (
					<Empty>
						<EmptyHeader>
							<EmptyTitle>No courses assigned</EmptyTitle>
							<EmptyDescription>
								Assign a course using the form above.
							</EmptyDescription>
						</EmptyHeader>
					</Empty>
				) : (
					<ItemGroup>
						{courses.map((course) => {
							const symbol = getCurrencySymbol(course.currency);
							const paid = course.remaining <= 0;

							return (
								<Item key={course.id} variant="outline">
									<ItemContent>
										<ItemTitle>{course.name}</ItemTitle>
										<ItemDescription>
											{symbol}
											{course.remaining.toLocaleString()} remaining of{" "}
											{symbol}
											{course.amount.toLocaleString()} ·{" "}
											{course.expiresAt
												? formatDate(course.expiresAt, {
														month: "short",
														day: "numeric",
														year: "numeric",
													})
												: "Lifetime access"}
										</ItemDescription>
									</ItemContent>
									<ItemActions>
										<BadgeGroup>
											<Badge variant={paid ? "success" : "warning"}>
												{paid ? "Paid" : "Pending"}
											</Badge>
											<Badge
												variant={course.isExpired ? "destructive" : "success"}
											>
												{course.isExpired ? "Expired" : "Active"}
											</Badge>
										</BadgeGroup>
										<Button
											variant="ghost"
											size="icon-sm"
											disabled={isRemoving}
											aria-label={`Remove ${course.name}`}
											onClick={() => onRemove(course.courseId)}
										>
											<Trash2Icon />
										</Button>
									</ItemActions>
								</Item>
							);
						})}
					</ItemGroup>
				)}
			</CardContent>
		</Card>
	);
}
