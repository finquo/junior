"use client";

import { useQueries, useQuery } from "@tanstack/react-query";
import { Badge } from "design/ui/badge";
import { Button } from "design/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { PlayIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/hooks/api";
import { getServerBaseUrl } from "@/hooks/url";
import type { API_Returns } from "@/lib/api";

type Course = API_Returns["student"]["getCourses"][number];
type Group = API_Returns["student"]["getCourseVideoGroups"][number];
type Video = Group["videos"][number];

type Candidate = {
	course: Course;
	module: Group;
	video: Video;
};

function VideoDurationBadge({ videoId }: { videoId: string }) {
	const { data } = useQuery(
		api.student.getPlayback.queryOptions({
			input: { videoId },
			refetchOnWindowFocus: false,
		}),
	);
	const [seconds, setSeconds] = useState<number | null>(null);
	const sourceUrl =
		data?.canWatch && data.sourceUrl
			? getServerBaseUrl(data.sourceUrl)
			: undefined;
	const minutes =
		seconds === null ? null : Math.max(1, Math.round(seconds / 60));
	const label = minutes === null ? null : `${minutes} min`;

	return (
		<>
			{sourceUrl && (
				// biome-ignore lint/a11y/useMediaCaption: Hidden metadata probe; this element never plays media.
				<video
					src={sourceUrl}
					preload="metadata"
					aria-hidden
					tabIndex={-1}
					className="hidden"
					onLoadedMetadata={(event) => setSeconds(event.currentTarget.duration)}
				/>
			)}
			{label && <Badge variant="neutral">{label}</Badge>}
		</>
	);
}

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
		) ??
		candidates.find(({ video }) => video.status === "unwatched") ??
		candidates[0];

	if (!selected) return null;

	const href =
		`/student/courses?courseId=${encodeURIComponent(selected.course.courseId)}&videoId=${encodeURIComponent(selected.video.id)}` as "/";
	const thumbnailSrc = selected.video.thumbnailUrl ?? "/banner-blobs.png";
	const progressLabel =
		selected.video.progress > 0
			? `${selected.video.progress}% watched`
			: "Not started yet";
	const badgeVariant = selected.video.progress > 0 ? "amber" : "neutral";

	return (
		<Card variant="main">
			<CardHeader>
				<CardTitle>{selected.video.name}</CardTitle>
				<CardDescription>
					{selected.course.name} · Module {selected.module.position}:{" "}
					{selected.module.name}
				</CardDescription>
				<CardAction>
					<Badge variant={badgeVariant}>{progressLabel}</Badge>
				</CardAction>
			</CardHeader>
			<CardContent>
				<div className="relative overflow-hidden rounded-base border-2 border-border">
					<img
						src={thumbnailSrc}
						alt={selected.video.name}
						className="aspect-video w-full object-cover"
					/>
					<div className="absolute right-2 bottom-2">
						<VideoDurationBadge
							key={selected.video.id}
							videoId={selected.video.id}
						/>
					</div>
				</div>
			</CardContent>
			<CardFooter className="justify-end">
				<Button
					variant="neutral"
					nativeButton={false}
					render={<Link href={href} />}
				>
					<PlayIcon />
					Continue
				</Button>
			</CardFooter>
		</Card>
	);
}
