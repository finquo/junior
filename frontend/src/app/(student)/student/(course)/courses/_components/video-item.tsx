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

export function VideoItem({
	video,
	courseId,
}: {
	video: Video;
	courseId: string;
}) {
	const isWatched = video.status === "watched";
	const progressLabel = isWatched
		? "Finished"
		: video.progress > 0
			? `${video.progress}% watched`
			: "Not started yet";
	const thumbnailSrc = video.thumbnailUrl ?? "/banner-blobs.png";
	const attachmentVariant = isWatched ? "main" : "main-muted";
	const href =
		`/student/videos/${video.id}?courseId=${encodeURIComponent(courseId)}` as "/";

	return (
		<Attachment
			className="max-sm:flex-wrap"
			variant={attachmentVariant}
			orientation="thumbnail"
		>
			<AttachmentMedia variant="thumbnail">
				<img src={thumbnailSrc} alt={video.name} />
				{isWatched && <Badge variant="teal">Watched</Badge>}
			</AttachmentMedia>
			<AttachmentContent className="max-sm:basis-full">
				<AttachmentTitle>{video.name}</AttachmentTitle>
				{video.description && (
					<AttachmentDescription className="text-balance">
						{video.description}
					</AttachmentDescription>
				)}
				<AttachmentDescription>{progressLabel}</AttachmentDescription>
				{!isWatched && (
					<Progress
						aria-label={`${video.name} progress`}
						value={video.progress}
					/>
				)}
			</AttachmentContent>
			<AttachmentTrigger
				aria-label={`Watch ${video.name}`}
				render={<Link href={href} />}
			/>
		</Attachment>
	);
}
