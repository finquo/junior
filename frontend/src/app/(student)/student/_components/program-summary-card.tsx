"use client";

import { useQuery } from "@tanstack/react-query";
import { Badge } from "design/ui/badge";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "design/ui/item";
import { Progress } from "design/ui/progress";
import { ArrowRightIcon, BookOpenIcon, GraduationCapIcon } from "lucide-react";
import Link from "next/link";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { LessonsDialog } from "../program/_components/journey";

export function ProgramSummaryCard({
	program,
}: {
	program: NonNullable<API_Returns["student"]["getProgram"]>;
}) {
	const { data: lessons = [] } = useQuery(
		api.student.getLessons.queryOptions(),
	);
	const doneCount = lessons.filter((lesson) => lesson.attended).length;
	const progressValue =
		lessons.length > 0 ? (doneCount / lessons.length) * 100 : 0;
	const nextLesson = lessons.find((lesson) => !lesson.attended);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Your program</CardTitle>
				<CardDescription>
					You finished {doneCount} of {lessons.length} lessons
				</CardDescription>
			</CardHeader>
			<CardContent>
				<ItemGroup>
					<Item>
						<ItemMedia variant="image">
							<GraduationCapIcon />
						</ItemMedia>
						<ItemContent>
							<ItemTitle>{program.name}</ItemTitle>
							{program.description ? (
								<ItemDescription>{program.description}</ItemDescription>
							) : null}
						</ItemContent>
						<ItemActions>
							<Badge variant="neutral">{program.lessons.length} lessons</Badge>
						</ItemActions>
					</Item>
					<Item variant="main">
						<Progress value={progressValue} className="w-full" />
					</Item>
					{nextLesson ? (
						<Item>
							<ItemMedia variant="icon">
								<BookOpenIcon />
							</ItemMedia>
							<ItemContent>
								<ItemTitle>{`Next up: Lesson ${nextLesson.position}`}</ItemTitle>
								<ItemDescription>{nextLesson.name}</ItemDescription>
							</ItemContent>
							<ItemActions>
								<Badge variant="neutral">Up next</Badge>
							</ItemActions>
						</Item>
					) : null}
				</ItemGroup>
			</CardContent>
			<CardFooter className="justify-end gap-2">
				<LessonsDialog lessons={lessons} />
				<Button nativeButton={false} render={<Link href="/student/program" />}>
					Open program
					<ArrowRightIcon />
				</Button>
			</CardFooter>
		</Card>
	);
}
