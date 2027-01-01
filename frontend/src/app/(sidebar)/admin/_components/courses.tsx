"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { formatLocaleLabel } from "utils";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { api } from "@/hooks/api";

export function DashboardCourses({ days }: { days: number }) {
	const { data = [], isPending } = useQuery(
		api.dashboard.courses.queryOptions({ input: { days } }),
	);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Course progress</CardTitle>
				<CardDescription>
					Enrollment and completion for every course
				</CardDescription>
			</CardHeader>
			<CardContent>
				{isPending && <Skeleton className="h-40 w-full" />}
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Course</TableHead>
							<TableHead>Language</TableHead>
							<TableHead>Enrolled</TableHead>
							<TableHead>New in {days} days</TableHead>
							<TableHead>Active</TableHead>
							<TableHead>Completed</TableHead>
							<TableHead>Completion rate</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{data.map((course) => {
							const rate =
								course.enrolled > 0
									? Math.round((course.completed / course.enrolled) * 100)
									: 0;
							return (
								<TableRow key={course.id}>
									<TableCell>
										<Button variant="link" asChild className="h-auto p-0">
											<Link href={`/courses/${course.id}` as "/"}>
												{course.name}
											</Link>
										</Button>
									</TableCell>
									<TableCell>{formatLocaleLabel(course.language)}</TableCell>
									<TableCell>{course.enrolled}</TableCell>
									<TableCell>{course.joined}</TableCell>
									<TableCell>{course.active}</TableCell>
									<TableCell>{course.completed}</TableCell>
									<TableCell>{rate}%</TableCell>
								</TableRow>
							);
						})}
					</TableBody>
				</Table>
			</CardContent>
		</Card>
	);
}
