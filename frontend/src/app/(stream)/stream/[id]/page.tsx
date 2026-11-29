"use client";

import { useMutation } from "@tanstack/react-query";
import { HlsJsVideo } from "@videojs/react/media/hlsjs-video";
import { Video, VideoPlayer } from "@videojs/react/video";
import { CircleAlertIcon } from "lucide-react";
import { useParams } from "next/navigation";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import { VideoSkin } from "@/components/videojs/video/skin";
import { api } from "@/hooks/api";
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

function PlaybackNotice({ reason }: { reason: string }) {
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

function Player({
	videoId,
	sourceUrl,
	manifestUrl,
}: {
	videoId: string;
	sourceUrl: string;
	manifestUrl: string;
}) {
	const manifestFullUrl = getServerBaseUrl(manifestUrl);
	const sourceFullUrl = getServerBaseUrl(sourceUrl);
	const markWatched = useMutation(
		api.student.markVideoWatched.mutationOptions({
			onError: () => {
				// Progress is best-effort; playback should keep working.
			},
		}),
	);

	return (
		<LoadQuery
			label="Course video"
			api={{
				queryKey: ["course-video-hls", videoId, manifestFullUrl] as const,
				queryFn: async () => {
					const response = await fetch(manifestFullUrl, { method: "HEAD" });
					return response.ok;
				},
				staleTime: Number.POSITIVE_INFINITY,
				refetchOnWindowFocus: false,
			}}
		>
			{(hasHls) => (
				<VideoPlayer>
					<VideoSkin className="aspect-video w-full">
						{hasHls ? (
							<HlsJsVideo
								src={manifestFullUrl}
								playsInline
								preload="metadata"
								crossOrigin="anonymous"
								onEnded={() => markWatched.mutate({ videoId })}
							/>
						) : (
							<Video
								src={sourceFullUrl}
								playsInline
								preload="metadata"
								onEnded={() => markWatched.mutate({ videoId })}
							/>
						)}
					</VideoSkin>
				</VideoPlayer>
			)}
		</LoadQuery>
	);
}

export default function Page() {
	const videoId = useParams<{ id: string }>().id;

	return (
		<LoadQuery
			label="Course video access"
			api={api.student.getPlayback.queryOptions({ input: { videoId } })}
		>
			{(playback) => {
				if (
					!playback.canWatch ||
					!playback.sourceUrl ||
					!playback.manifestUrl
				) {
					return <PlaybackNotice reason={playback.reason ?? "unavailable"} />;
				}

				return (
					<Player
						videoId={videoId}
						sourceUrl={playback.sourceUrl}
						manifestUrl={playback.manifestUrl}
					/>
				);
			}}
		</LoadQuery>
	);
}
