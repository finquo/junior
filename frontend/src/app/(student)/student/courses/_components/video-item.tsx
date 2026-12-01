"use client";

import { CheckIcon, CirclePlayIcon, LockIcon } from "lucide-react";
import { useQueryState } from "nuqs";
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
import { Progress } from "@/components/ui/progress";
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
		<Attachment
			size={"lg"}
			className="w-full border-2 border-dashed"
			orientation={"horizontal"}
		>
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

	return (
		<Attachment
			size={"lg"}
			className={isWatched ? "border-2 border-primary" : "border-2 bg-muted"}
			orientation={"thumbnail"}
		>
			<AttachmentMedia variant={"thumbnail"}>
				<img src={thumbnailSrc} alt={video.name} />
				{isPlaying && (
					<Badge className="absolute top-1 left-1">Now playing</Badge>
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
