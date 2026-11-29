"use client";

import { HlsJsVideo } from "@videojs/react/media/hlsjs-video";
import {
	Video,
	VideoPlayer as VideoPlayerPrimitive,
} from "@videojs/react/video";
import { CircleAlertIcon } from "lucide-react";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import { VideoSkin } from "@/components/videojs/video/skin";
import { LoadQuery } from "@/hooks/load";
import { getServerBaseUrl } from "@/hooks/url";

function getPlaybackMessage(reason: string) {
	switch (reason) {
		case "expired":
			return "Your access to this course has expired. You can still view the course details.";
		case "locked":
			return "This module is locked. Watch the previous module and wait for its unlock gap.";
		case "not_enrolled":
			return "This course is not assigned to your account.";
		case "not_found":
			return "This video could not be found.";
		default:
			return "This playback link is not available.";
	}
}

export function PlaybackNotice({ reason }: { reason: string }) {
	return (
		<Empty>
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<CircleAlertIcon />
				</EmptyMedia>
				<EmptyTitle>Playback unavailable</EmptyTitle>
				<EmptyDescription>{getPlaybackMessage(reason)}</EmptyDescription>
			</EmptyHeader>
		</Empty>
	);
}

export function VideoPlayer({
	sourceUrl,
	manifestUrl,
	onEnded,
}: {
	sourceUrl: string;
	manifestUrl: string;
	onEnded?: () => void;
}) {
	const manifestFullUrl = getServerBaseUrl(manifestUrl);
	const sourceFullUrl = getServerBaseUrl(sourceUrl);

	return (
		<LoadQuery
			label="Course video"
			api={{
				queryKey: ["course-video-hls", manifestFullUrl] as const,
				queryFn: async () => {
					const response = await fetch(manifestFullUrl, { method: "HEAD" });
					return response.ok;
				},
				staleTime: Number.POSITIVE_INFINITY,
				refetchOnWindowFocus: false,
			}}
		>
			{(hasHls) => (
				<VideoPlayerPrimitive>
					<VideoSkin className="aspect-video w-full">
						{hasHls ? (
							<HlsJsVideo
								src={manifestFullUrl}
								playsInline
								preload="metadata"
								crossOrigin="anonymous"
								onEnded={onEnded}
							/>
						) : (
							<Video
								src={sourceFullUrl}
								playsInline
								preload="metadata"
								onEnded={onEnded}
							/>
						)}
					</VideoSkin>
				</VideoPlayerPrimitive>
			)}
		</LoadQuery>
	);
}
