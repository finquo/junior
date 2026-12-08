"use client";

import { HlsJsVideo, type HlsSource } from "@videojs/react/media/hlsjs-video";
import {
	Video,
	VideoPlayer as VideoPlayerPrimitive,
} from "@videojs/react/video";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "design/ui/empty";
import { CircleAlertIcon } from "lucide-react";
import { useMemo, useRef } from "react";
import { VideoSkin } from "@/components/videojs/video/skin";
import { getServerBaseUrl } from "@/hooks/url";
import { LoadQuery } from "./load-query";
import { useLowData } from "./low-data";

/** Neo copy of `@/components/custom/video-player` for the student area. */

/** Seconds after `tryAt` during which pausing still shows the prompt. */
const TRY_WINDOW_SECONDS = 10;

function getPlaybackMessage(reason: string) {
	switch (reason) {
		case "expired":
			return "Your access to this course has expired. You can still view the course details.";
		case "locked":
			return "This module is not open yet.";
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
	initialProgress = 0,
	autoPlay = false,
	tryAt,
	onPauseAtTry,
	onEnded,
	onProgress,
	onWatchTime,
}: {
	sourceUrl: string;
	manifestUrl: string;
	initialProgress?: number;
	autoPlay?: boolean;
	tryAt?: number | null;
	onPauseAtTry?: (isFullscreen: boolean) => void;
	onEnded?: () => void;
	onProgress?: (progress: number) => void;
	onWatchTime?: (seconds: number) => void;
}) {
	const lowData = useLowData((state) => state.lowData);
	const manifestFullUrl = getServerBaseUrl(manifestUrl);
	const sourceFullUrl = getServerBaseUrl(sourceUrl);
	const hlsSource = useMemo<HlsSource>(
		() => ({
			src: manifestFullUrl,
			maxAutoResolution: lowData ? "360p" : undefined,
		}),
		[manifestFullUrl, lowData],
	);
	const resumeProgress =
		initialProgress > 0 && initialProgress < 100 ? initialProgress : 0;
	const lastStep = useRef(resumeProgress);
	const lastTime = useRef<number | null>(null);
	const watchedSeconds = useRef(0);

	/** Sends watch time in ~30s heartbeats while the media is actually playing. */
	const trackWatchTime = (media: HTMLMediaElement) => {
		if (!onWatchTime) return;

		const last = lastTime.current;
		lastTime.current = media.currentTime;

		const delta = last === null ? 0 : media.currentTime - last;
		if (media.paused || delta <= 0 || delta >= 5) return;

		watchedSeconds.current += delta;
		if (watchedSeconds.current < 30) return;

		onWatchTime(Math.round(watchedSeconds.current));
		watchedSeconds.current = 0;
	};

	const handleLoadedMetadata = (
		event: React.SyntheticEvent<HTMLMediaElement>,
	) => {
		const media = event.currentTarget;
		// A finished video starts over instead of jumping to its end.
		if (resumeProgress <= 0 || resumeProgress >= 100) return;
		if (!Number.isFinite(media.duration) || media.duration <= 0) return;

		media.currentTime = (media.duration * resumeProgress) / 100;
	};

	const handleTimeUpdate = (event: React.SyntheticEvent<HTMLMediaElement>) => {
		const media = event.currentTarget;
		trackWatchTime(media);

		if (!onProgress) return;
		if (!Number.isFinite(media.duration) || media.duration <= 0) return;

		const step = Math.min(
			100,
			Math.floor((media.currentTime / media.duration) * 10) * 10,
		);
		if (step <= lastStep.current) return;

		lastStep.current = step;
		onProgress(step);
	};

	const handlePause = (event: React.SyntheticEvent<HTMLMediaElement>) => {
		if (tryAt == null || !onPauseAtTry) return;

		const media = event.currentTarget;
		if (media.ended) return;
		if (
			media.currentTime < tryAt ||
			media.currentTime > tryAt + TRY_WINDOW_SECONDS
		) {
			return;
		}

		const safariMedia = media as HTMLVideoElement & {
			isFullscreen?: boolean;
			webkitPresentationMode?: string;
		};
		const isFullscreen =
			document.fullscreenElement != null ||
			(
				document as Document & {
					webkitFullscreenElement?: Element | null;
				}
			).webkitFullscreenElement != null ||
			safariMedia.isFullscreen === true ||
			safariMedia.webkitPresentationMode === "fullscreen";

		onPauseAtTry(isFullscreen);
	};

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
			{(hasHls) => {
				const crossOrigin = hasHls ? "anonymous" : undefined;

				return (
					<VideoPlayerPrimitive>
						<VideoSkin className="w-full overflow-hidden rounded-xl border-2 border-border after:border-0">
							{hasHls ? (
								<HlsJsVideo
									source={hlsSource}
									autoPlay={autoPlay}
									playsInline
									preload="metadata"
									crossOrigin={crossOrigin}
									onLoadedMetadata={handleLoadedMetadata}
									onTimeUpdate={handleTimeUpdate}
									onPause={handlePause}
									onEnded={onEnded}
								/>
							) : (
								<Video
									src={sourceFullUrl}
									autoPlay={autoPlay}
									playsInline
									preload="metadata"
									onLoadedMetadata={handleLoadedMetadata}
									onTimeUpdate={handleTimeUpdate}
									onPause={handlePause}
									onEnded={onEnded}
								/>
							)}
						</VideoSkin>
					</VideoPlayerPrimitive>
				);
			}}
		</LoadQuery>
	);
}
