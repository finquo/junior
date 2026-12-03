"use client";

import { cn } from "cn";
import { Badge } from "design/ui/badge";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "design/ui/empty";
import { CirclePlayIcon, ClapperboardIcon, VideoIcon } from "lucide-react";
import { useQueryState } from "nuqs";
import { useEffect } from "react";
import type { API_Returns } from "@/lib/api";
import {
	TimelineAction,
	TimelineContent,
	TimelineHeader,
	TimelineIndicator,
	TimelineItem,
	Timeline as TimelineRoot,
	TimelineSeparator,
	TimelineTitle,
} from "../../../_components/timeline";
import { ModuleLockBadge } from "./module-lock";
import { ModuleProgress } from "./module-progress";
import { ModuleQuizItem } from "./quiz-item";
import { ModuleLockedItem, VideoItem } from "./video-item";

type Modules = API_Returns["student"]["getCourseVideoGroups"];

export function Timeline({
	courseId,
	modules,
}: {
	courseId: string;
	modules: Modules;
}) {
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
					const videosAttended =
						module.videos.length > 0 &&
						module.videos.every((video) => video.status === "watched");
					const moduleUnlocked = !module.locked;
					const isSelected = module.id === selected?.id;
					const isOpen = isSelected;
					// Collapsed: stretch the title button over the whole item so a click anywhere opens it.
					const titleClass = cn(
						"cursor-pointer text-start",
						!isOpen && "after:absolute after:inset-0 after:content-['']",
					);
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
								<TimelineTitle
									render={
										<button
											type="button"
											className={titleClass}
											aria-expanded={isOpen}
											onClick={() => setModuleId(module.id)}
										/>
									}
								>
									{`Module ${module.position}: ${module.name}`}
								</TimelineTitle>
								{(module.locked || isPlaying) && (
									<TimelineAction>
										{isPlaying && (
											<Badge variant="amber">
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
							{isOpen && (
								<TimelineContent className="flex flex-col gap-3 pt-3">
									{emptyState}
									{module.locked && (
										<ModuleLockedItem unlockAt={module.unlockAt} />
									)}
									{module.quiz.length > 0 && (
										<ModuleQuizItem
											courseId={courseId}
											moduleId={module.id}
											quiz={module.quiz}
											moduleUnlocked={moduleUnlocked}
											videosAttended={videosAttended}
										/>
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
