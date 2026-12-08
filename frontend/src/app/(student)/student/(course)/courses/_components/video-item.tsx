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
import Link from "next/link";
import type { API_Returns } from "@/lib/api";
import { formatVideoDuration } from "@/lib/utils";

type Video =
	API_Returns["student"]["getCourseVideoGroups"][number]["videos"][number];

export function VideoItem({ video }: { video: Video }) {
	const isWatched = video.status === "watched";
	const progressLabel =
		!isWatched && video.progress > 0 ? `${video.progress}% watched` : null;
	const thumbnailSrc = video.thumbnailUrl ?? "/banner-blobs.png";
	const durationLabel = formatVideoDuration(video.duration);

	return (
		<Attachment
			variant={isWatched ? "main-inverted" : "main-muted-inverted"}
			orientation="thumbnail"
		>
			<AttachmentMedia variant="thumbnail">
				<img src={thumbnailSrc} alt={video.name} />
				{isWatched && <Badge variant="main">Watched</Badge>}
				{!video.canWatch && !isWatched && (
					<Badge variant="orange">Locked</Badge>
				)}
			</AttachmentMedia>
			<AttachmentContent>
				<AttachmentTitle>{video.name}</AttachmentTitle>
				{video.description && (
					<AttachmentDescription>{video.description}</AttachmentDescription>
				)}
				<div className="flex flex-row items-center gap-1">
					{durationLabel && <Badge variant="neutral">{durationLabel}</Badge>}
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
			{video.canWatch && (
				<AttachmentTrigger
					aria-label={`Watch ${video.name}`}
					render={<Link href={`/student/videos/${video.id}`} />}
				/>
			)}
		</Attachment>
	);
}
