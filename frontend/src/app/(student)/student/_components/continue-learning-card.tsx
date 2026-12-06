"use client";

import { useQueries } from "@tanstack/react-query";
import { Badge } from "design/ui/badge";
import { Button } from "design/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { PlayIcon } from "lucide-react";
import Link from "next/link";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";

type Course = Pick<
	API_Returns["student"]["getCourses"][number],
	"courseId" | "name"
>;
type Group = API_Returns["student"]["getCourseVideoGroups"][number];
type Video = Group["videos"][number];

type Candidate = {
	course: Course;
	module: Group;
	video: Video;
};

export function ContinueLearningCard({ courses }: { courses: Course[] }) {
	const groupQueries = useQueries({
		queries: courses.map((course) =>
			api.student.getCourseVideoGroups.queryOptions({
				input: { courseId: course.courseId },
			}),
		),
	});

	const candidates = groupQueries.flatMap((query, index) => {
		const course = courses[index];
		if (!course) return [];

		return (query.data ?? []).flatMap((module) =>
			module.videos
				.filter((video) => video.canWatch)
				.map((video) => ({ course, module, video })),
		);
	});

	const selected: Candidate | undefined =
		candidates.find(
			({ video }) => video.progress > 0 && video.progress < 100,
		) ?? candidates.find(({ video }) => video.status === "unwatched");

	if (!selected) return null;

	const thumbnailSrc = selected.video.thumbnailUrl ?? "/banner-blobs.png";
	const durationLabel =
		selected.video.duration === null
			? null
			: `${Math.max(1, Math.round(selected.video.duration / 60))} min`;
	const progressLabel =
		selected.video.progress > 0
			? `${selected.video.progress}% watched`
			: "Not started yet";

	return (
		<Card variant="main">
			<CardHeader>
				<CardTitle>{selected.video.name}</CardTitle>
				<CardDescription>
					{selected.course.name} · Module {selected.module.position}:{" "}
					{selected.module.name}
				</CardDescription>
				<CardAction>
					<Badge variant={selected.video.progress > 0 ? "amber" : "neutral"}>
						{progressLabel}
					</Badge>
				</CardAction>
			</CardHeader>
			<CardContent>
				<div className="relative overflow-hidden rounded-base border-2 border-border">
					<img
						src={thumbnailSrc}
						alt={selected.video.name}
						className="aspect-video w-full object-cover"
					/>
					{durationLabel && (
						<Badge variant="neutral" className="absolute right-2 bottom-2">
							{durationLabel}
						</Badge>
					)}
					<Button
						className="absolute inset-0 m-auto h-fit w-fit"
						variant="neutral"
						nativeButton={false}
						render={<Link href={`/student/videos/${selected.video.id}`} />}
					>
						<PlayIcon />
						Continue
					</Button>
				</div>
			</CardContent>
		</Card>
	);
}
