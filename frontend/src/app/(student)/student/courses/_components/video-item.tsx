"use client";

import {
	Attachment,
	AttachmentAction,
	AttachmentActions,
	AttachmentContent,
	AttachmentDescription,
	AttachmentMedia,
	AttachmentTitle,
	AttachmentTrigger,
} from "design/ui/attachment";
import { Badge } from "design/ui/badge";
import { Progress } from "design/ui/progress";
import { CheckIcon, LockIcon } from "lucide-react";
import { useQueryState } from "nuqs";
import type { API_Returns } from "@/lib/api";

type Video =
	API_Returns["student"]["getCourseVideoGroups"][number]["videos"][number];

export function ModuleLockedItem({
	unlockAt,
}: {
	unlockAt: Date | string | null;
}) {
	const description = unlockAt
		? "This module opens soon. Keep going!"
		: "Finish the module before to open this.";

	return (
		<Attachment className="w-full border-dashed" orientation="horizontal">
			<AttachmentMedia>
				<LockIcon />
			</AttachmentMedia>
			<AttachmentContent className="flex flex-col">
				<AttachmentTitle>This module is locked</AttachmentTitle>
				<AttachmentDescription>{description}</AttachmentDescription>
			</AttachmentContent>
		</Attachment>
	);
}

export function VideoItem({ video }: { video: Video }) {
	const [videoId, setVideoId] = useQueryState("videoId");
	const isWatched = video.status === "watched";
	const isPlaying = video.id === videoId;
	let progressLabel = "Not started yet";
	if (video.progress > 0) progressLabel = `${video.progress}% watched`;
	if (isWatched) progressLabel = "Finished";
	const thumbnailSrc = video.thumbnailUrl ?? "/banner-blobs.png";
	const className = isWatched ? "bg-chart-4" : "bg-secondary-background";

	return (
		<Attachment className={className} orientation="horizontal">
			<AttachmentMedia variant="image" className="aspect-video w-40">
				<img src={thumbnailSrc} alt={video.name} />
				{isPlaying && (
					<Badge variant="amber" className="absolute top-1 left-1">
						Now playing
					</Badge>
				)}
			</AttachmentMedia>
			<AttachmentContent className="flex flex-col">
				<AttachmentTitle>{video.name}</AttachmentTitle>
				{video.description && (
					<AttachmentDescription className="line-clamp-2 whitespace-normal">
						{video.description}
					</AttachmentDescription>
				)}
				<AttachmentDescription>{progressLabel}</AttachmentDescription>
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
					<AttachmentAction aria-label="Watched">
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
