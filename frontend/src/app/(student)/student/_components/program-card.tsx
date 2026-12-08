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
	ItemMedia,
	ItemTitle,
} from "design/ui/item";
import { ArrowRightIcon, GraduationCapIcon } from "lucide-react";
import Link from "next/link";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { LessonsDialog } from "../program/_components/journey";

export function ProgramCard({
	program,
}: {
	program: NonNullable<API_Returns["student"]["getProgram"]>;
}) {
	const { data: lessons = [] } = useQuery(
		api.student.getLessons.queryOptions(),
	);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Your program</CardTitle>
				<CardDescription>What you are enrolled in.</CardDescription>
			</CardHeader>
			<CardContent>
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
