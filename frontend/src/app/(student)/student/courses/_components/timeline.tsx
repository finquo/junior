"use client";

import { CheckIcon, ClapperboardIcon, VideoIcon } from "lucide-react";
import { useQueryState } from "nuqs";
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
import {
	Attachment,
	AttachmentAction,
	AttachmentActions,
	AttachmentContent,
	AttachmentDescription,
	AttachmentMedia,
	AttachmentTitle,
	AttachmentTrigger,
} from "@/components/ui/attachment";
import { Badge } from "@/components/ui/badge";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import type { API_Returns } from "@/lib/api";
import { ModuleLockBadge } from "./module-lock";

type Modules = API_Returns["student"]["getCourseVideoGroups"];
type Group = Modules[number];
type Video = Group["videos"][number];

export function VideoItem({ video }: { video: Video }) {
	const [, setVideoId] = useQueryState("videoId");
	const isWatched = video.status === "watched";

	return (
		<Attachment
			size={"lg"}
			className={isWatched ? "border-2 border-primary" : "border-2 bg-muted"}
			orientation={"thumbnail"}
		>
			<AttachmentMedia variant={"thumbnail"}>
				<img src={"/banner-blobs.png"} alt={video.name} />
			</AttachmentMedia>
			<AttachmentContent className="flex flex-col">
				<AttachmentTitle>{video.name}</AttachmentTitle>
				{video.description && (
					<AttachmentDescription>{video.description}</AttachmentDescription>
				)}
				{!isWatched && (
					<Progress
						className="mt-auto"
						aria-label={`${video.name} progress`}
						value={video.progress}
					/>
				)}
			</AttachmentContent>
			{isWatched && (
				<AttachmentActions>
					<AttachmentAction aria-label="Remove sales-dashboard.pdf">
						<CheckIcon />
					</AttachmentAction>
				</AttachmentActions>
			)}
			{video.canWatch && (
				<AttachmentTrigger
					aria-label={`Watch ${video.name}`}
					onClick={() => setVideoId(video.id)}
				/>
			)}
		</Attachment>
	);
}

export function Timeline({ modules }: { modules: Modules }) {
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
					<EmptyTitle>No modules yet</EmptyTitle>
					<EmptyDescription>
						Modules will appear here once your course is set up.
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		);

	return (
		<div>
			<TimelineRoot className="p-0" value={activeStep}>
				{modules.map((module) => {
					const isAttended = module.status === "attended";
					const emptyState =
						module.videos.length === 0 ? (
							<Empty>
								<EmptyHeader>
									<EmptyMedia variant="icon">
										<VideoIcon />
									</EmptyMedia>
									<EmptyTitle>No videos yet</EmptyTitle>
									<EmptyDescription>
										Videos will appear here once added to this module.
									</EmptyDescription>
								</EmptyHeader>
							</Empty>
						) : null;

					return (
						<TimelineItem key={module.id} step={module.position}>
							<TimelineIndicator />
							<TimelineSeparator />
							<TimelineHeader>
								<TimelineTitle>{`Module ${module.position}: ${module.name}`}</TimelineTitle>
								{(isAttended || module.locked) && (
									<TimelineAction>
										{isAttended ? (
											<Badge variant="success">Attended</Badge>
										) : (
											<ModuleLockBadge
												locked={module.locked}
												unlockAt={module.unlockAt}
											/>
										)}
									</TimelineAction>
								)}
							</TimelineHeader>
							{emptyState ? (
								<TimelineContent>{emptyState}</TimelineContent>
							) : (
								<TimelineContent className="flex flex-row flex-wrap gap-3 pt-2">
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
