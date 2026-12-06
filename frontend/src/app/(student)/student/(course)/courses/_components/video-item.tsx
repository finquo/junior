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
import { Progress, ProgressLabel, ProgressValue } from "design/ui/progress";
import { LockIcon } from "lucide-react";
import Link from "next/link";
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
	const isWatched = video.status === "watched";
	const progressLabel =
		!isWatched && video.progress > 0 ? `${video.progress}% watched` : null;
	const thumbnailSrc = video.thumbnailUrl ?? "/banner-blobs.png";
	const durationLabel =
		video.duration === null
			? null
			: `${Math.max(1, Math.round(video.duration / 60))} min`;

	return (
		<Attachment
			className="max-sm:flex-wrap"
			variant={isWatched ? "main-inverted" : "main-muted-inverted"}
			orientation="thumbnail"
		>
			<AttachmentMedia variant="thumbnail">
				<img src={thumbnailSrc} alt={video.name} />
				{isWatched && <Badge variant="main">Watched</Badge>}
			</AttachmentMedia>
			<AttachmentContent className="flex flex-col gap-1 py-1 max-sm:basis-full">
				<AttachmentTitle>{video.name}</AttachmentTitle>
				{video.description && (
					<AttachmentDescription className="text-balance">
						{video.description}
					</AttachmentDescription>
				)}
				<div className="mt-auto flex flex-row items-center gap-1">
					{durationLabel && (
						<Badge variant="neutral" className="w-fit">
							{durationLabel}
						</Badge>
					)}
					{progressLabel && (
						<Progress
							aria-label={`${video.name} progress`}
							value={video.progress}
						>
							<ProgressLabel>{progressLabel}</ProgressLabel>
							<ProgressValue />
						</Progress>
					)}
				</div>
			</AttachmentContent>
			<AttachmentTrigger
				aria-label={`Watch ${video.name}`}
				render={<Link href={`/student/videos/${video.id}`} />}
			/>
		</Attachment>
	);
}
