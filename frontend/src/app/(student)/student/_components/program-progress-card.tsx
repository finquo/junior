"use client";

import { useQuery } from "@tanstack/react-query";
import { Badge } from "design/ui/badge";
import {
	Card,
	CardContent,
	CardDescription,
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
import { Progress, ProgressLabel, ProgressValue } from "design/ui/progress";
import { BookOpenIcon } from "lucide-react";
import { api } from "@/hooks/api";

export function ProgramProgressCard() {
	const { data: lessons = [] } = useQuery(
		api.student.getLessons.queryOptions(),
	);
	const doneCount = lessons.filter((lesson) => lesson.attended).length;
	const progressValue =
		lessons.length > 0 ? (doneCount / lessons.length) * 100 : 0;
	const nextLessons = lessons.filter((lesson) => !lesson.attended).slice(0, 5);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Your journey</CardTitle>
				<CardDescription>
					You finished {doneCount} of {lessons.length} lessons
				</CardDescription>
			</CardHeader>
			<CardContent>
				<ItemGroup>
					<Item variant="main">
						<Progress value={progressValue} className="w-full">
							<ProgressLabel>Progress</ProgressLabel>
							<ProgressValue />
						</Progress>
					</Item>
					{nextLessons.map((lesson, i) => (
						<Item key={lesson.id} variant={i === 0 ? "main" : "default"}>
							<ItemMedia variant="icon">
								<BookOpenIcon />
							</ItemMedia>
							<ItemContent>
								<ItemTitle>{`Lesson ${lesson.position}`}</ItemTitle>
								<ItemDescription>{lesson.name}</ItemDescription>
							</ItemContent>
							{i === 0 ? (
								<ItemActions>
									<Badge variant="neutral">Up next</Badge>
								</ItemActions>
							) : null}
						</Item>
					))}
				</ItemGroup>
			</CardContent>
		</Card>
	);
}
