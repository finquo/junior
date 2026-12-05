"use client";

import { Badge } from "design/ui/badge";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "design/ui/collapsible";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { API_Returns } from "@/lib/api";
import {
	TimelineAction,
	TimelineHeader,
	TimelineIndicator,
	TimelineItem,
	Timeline as TimelineRoot,
	TimelineSeparator,
	TimelineTitle,
} from "../../../_components/timeline";
import { VideoItem } from "../courses/_components/video-item";

type Module = API_Returns["student"]["getCourseVideoGroups"][number];

export function ModuleTimeline({
	module,
	courseId,
	expandedVideoId,
	nowPlayingVideoId,
}: {
	module: Module;
	courseId: string;
	expandedVideoId?: string;
	nowPlayingVideoId?: string;
}) {
	const hasQuiz = module.quiz.length > 0;
	const quizStep = module.videos.length + 1;
	const completeStep = hasQuiz ? quizStep + 1 : quizStep;
	const activeStep =
		module.videos.find((video) => video.status !== "watched")?.position ??
		(hasQuiz && module.status !== "attended" ? quizStep : completeStep);
	const moduleHref =
		`/student/modules/${module.id}?courseId=${encodeURIComponent(courseId)}` as "/";

	if (module.videos.length === 0 && !hasQuiz) return null;

	return (
		<TimelineRoot key={expandedVideoId} className="p-0" value={activeStep - 1}>
			{module.videos.map((video) => (
				<VideoTimelineItem
					key={video.id}
					video={video}
					courseId={courseId}
					expanded={video.id === expandedVideoId}
					nowPlaying={video.id === nowPlayingVideoId}
				/>
			))}
			{hasQuiz && (
				<TimelineItem key="quiz" step={quizStep}>
					<TimelineIndicator className="rounded-sm" />
					<TimelineSeparator />
					<TimelineHeader>
						<TimelineTitle>
							<Link
								href={moduleHref}
								className="block rounded-base focus-visible:outline-2"
							>
								Quiz
							</Link>
						</TimelineTitle>
					</TimelineHeader>
				</TimelineItem>
			)}
		</TimelineRoot>
	);
}

type Video = Module["videos"][number];

function VideoTimelineItem({
	video,
	courseId,
	expanded,
	nowPlaying,
}: {
	video: Video;
	courseId: string;
	expanded: boolean;
	nowPlaying: boolean;
}) {
	const [open, setOpen] = useState(expanded);

	useEffect(() => {
		if (nowPlaying) {
			setOpen(true);
			const timeoutId = window.setTimeout(() => setOpen(false), 10_000);
			return () => window.clearTimeout(timeoutId);
		}

		setOpen(expanded);
	}, [expanded, nowPlaying]);

	return (
		<TimelineItem step={video.position}>
			<TimelineIndicator className="rounded-sm" />
			<TimelineSeparator />
			<Collapsible className="w-full" open={open} onOpenChange={setOpen}>
				<TimelineHeader>
					<TimelineTitle>
						<CollapsibleTrigger className="block w-full cursor-pointer rounded-base text-left focus-visible:outline-2">
							{video.name}
						</CollapsibleTrigger>
					</TimelineTitle>
					{nowPlaying && (
						<TimelineAction>
							<Badge variant="amber">Now Playing</Badge>
						</TimelineAction>
					)}
				</TimelineHeader>
				<CollapsibleContent className="p-2 ps-1">
					<VideoItem video={video} courseId={courseId} />
				</CollapsibleContent>
			</Collapsible>
		</TimelineItem>
	);
}
