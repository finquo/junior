"use client";

import {
	Attachment,
	AttachmentContent,
	AttachmentDescription,
	AttachmentMedia,
	AttachmentTitle,
	AttachmentTrigger,
} from "design/ui/attachment";
import { Badge } from "design/ui/badge";
import { Progress } from "design/ui/progress";
import { LockIcon } from "lucide-react";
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
	const attachmentVariant = isWatched ? "main" : "main-muted";
	const statusLabel = isPlaying ? "Now playing" : isWatched ? "Watched" : null;
	const statusVariant = isPlaying ? "amber" : "teal";

	return (
		<Attachment variant={attachmentVariant} orientation="thumbnail">
			<AttachmentMedia variant="thumbnail">
				<img src={thumbnailSrc} alt={video.name} />
				{statusLabel && <Badge variant={statusVariant}>{statusLabel}</Badge>}
			</AttachmentMedia>
			<AttachmentContent>
				<AttachmentTitle>{video.name}</AttachmentTitle>
				{video.description && (
					<AttachmentDescription>{video.description}</AttachmentDescription>
				)}
				<AttachmentDescription>{progressLabel}</AttachmentDescription>
				{!isWatched && (
					<Progress
						aria-label={`${video.name} progress`}
						value={video.progress}
					/>
				)}
			</AttachmentContent>
			{video.canWatch && (
				<AttachmentTrigger
					aria-label={`Watch ${video.name}`}
					onClick={() => setVideoId(video.id)}
				/>
			)}
		</Attachment>
	);
}
