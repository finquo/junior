"use client";

import { CirclePlayIcon, ClapperboardIcon, VideoIcon } from "lucide-react";
import { useQueryState } from "nuqs";
import { useEffect } from "react";
import {
	TimelineAction,
	TimelineContent,
	TimelineHeader,
	TimelineIndicator,
	TimelineItem,
	Timeline as TimelineRoot,
	TimelineSeparator,
	TimelineTitle,
} from "@/components/reui/timeline";
import { Badge } from "@/components/ui/badge";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import type { API_Returns } from "@/lib/api";
import { ModuleLockBadge } from "./module-lock";
import { ModuleProgress } from "./module-progress";
import { ModuleQuizItem } from "./quiz-item";
import { ModuleLockedItem, VideoItem } from "./video-item";

type Modules = API_Returns["student"]["getCourseVideoGroups"];

export function Timeline({ modules }: { modules: Modules }) {
	const [moduleId, setModuleId] = useQueryState("moduleId");
	const [videoId, setVideoId] = useQueryState("videoId");
	const selected =
		modules.find((module) => module.id === moduleId) ??
		modules.find((module) => module.videos.some((v) => v.id === videoId)) ??
		modules.find((module) => module.status === "upcoming") ??
		modules[0];

	// Resume the first started-but-unfinished video when the course loads
	// without a video in the URL (first visit or after switching course).
	useEffect(() => {
		if (videoId) return;
		const resume = modules
			.flatMap((module) => module.videos)
			.find(
				(video) => video.canWatch && video.progress > 0 && video.progress < 100,
			);
		if (resume) void setVideoId(resume.id);
	}, [modules, videoId, setVideoId]);

	const activeStep =
		modules.find((module) => module.status === "upcoming")?.position ??
		modules.length + 1;

	if (modules.length === 0)
		return (
			<Empty>
				<EmptyHeader>
					<EmptyMedia variant="icon">
						<ClapperboardIcon />
					</EmptyMedia>
					<EmptyTitle>Modules coming soon</EmptyTitle>
					<EmptyDescription>
						Your first module is on its way. Check back soon!
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		);

	return (
		<div>
			<TimelineRoot className="p-0" value={activeStep}>
				{modules.map((module) => {
					const isAttended = module.status === "attended";
					const isSelected = module.id === selected?.id;
					const isOpen = isSelected;
					const isPlaying = module.videos.some((v) => v.id === videoId);
					const emptyState =
						module.videos.length === 0 ? (
							<Empty>
								<EmptyHeader>
									<EmptyMedia variant="icon">
										<VideoIcon />
									</EmptyMedia>
									<EmptyTitle>Videos coming soon</EmptyTitle>
									<EmptyDescription>
										New videos for this module are on the way. Check back soon!
									</EmptyDescription>
								</EmptyHeader>
							</Empty>
						) : null;

					return (
						<TimelineItem key={module.id} step={module.position}>
							<TimelineIndicator />
							<TimelineSeparator />
							<TimelineHeader>
								<TimelineTitle asChild>
									<button
										type="button"
										className="cursor-pointer text-start"
										aria-expanded={isOpen}
										onClick={() => setModuleId(module.id)}
									>
										{`Module ${module.position}: ${module.name}`}
									</button>
								</TimelineTitle>
								{(module.locked || isPlaying) && (
									<TimelineAction>
										{isPlaying && (
											<Badge variant="info">
												<CirclePlayIcon />
												Now playing
											</Badge>
										)}
										<ModuleLockBadge
											locked={module.locked}
											unlockAt={module.unlockAt}
										/>
									</TimelineAction>
								)}
							</TimelineHeader>
							{!emptyState && (
								<TimelineContent className="pt-2">
									<ModuleProgress module={module} />
								</TimelineContent>
							)}
							{isOpen && emptyState && (
								<TimelineContent>{emptyState}</TimelineContent>
							)}
							{isOpen && !emptyState && (
								<TimelineContent className="flex flex-col gap-3 pt-3">
									{module.locked && (
										<ModuleLockedItem unlockAt={module.unlockAt} />
									)}
									{isAttended && module.quiz.length > 0 && (
										<ModuleQuizItem moduleId={module.id} quiz={module.quiz} />
									)}
									{module.videos.map((video) => (
										<VideoItem key={video.id} video={video} />
									))}
								</TimelineContent>
							)}
						</TimelineItem>
					);
				})}
			</TimelineRoot>
		</div>
	);
}
