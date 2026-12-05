"use client";

import { useQuery } from "@tanstack/react-query";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { useRouter } from "next/navigation";
import { api } from "@/hooks/api";
import { VideoPlayer } from "../../../../_components/video-player";
import { useAutoPlay } from "../../courses/_components/autoplay";
import {
	TRY_DESCRIPTION,
	TRY_TITLE,
	useVideoTracking,
} from "./use-video-tracking";
import { findNeighbors, videoHref } from "./video-neighbors";

export function StudentVideoPlayer({
	videoId,
	playback,
}: {
	videoId: string;
	playback: {
		sourceUrl: string;
		manifestUrl: string;
		progress: number;
		tryAt?: number | null;
	};
}) {
	const router = useRouter();
	const { autoPlay } = useAutoPlay();
	const { data: page } = useQuery(
		api.student.getVideoPage.queryOptions({ input: { videoId } }),
	);
	const { nextVideo } = findNeighbors(page?.modules ?? [], videoId);
	const tracking = useVideoTracking({ videoId });

	return (
		<>
			<VideoPlayer
				key={videoId}
				sourceUrl={playback.sourceUrl}
				manifestUrl={playback.manifestUrl}
				initialProgress={playback.progress}
				tryAt={playback.tryAt}
				onPauseAtTry={tracking.handlePauseAtTry}
				autoPlay={autoPlay}
				onEnded={() => {
					tracking.markWatched();
					if (autoPlay && nextVideo) router.push(videoHref(nextVideo.id));
				}}
				onProgress={tracking.handleProgress}
				onWatchTime={tracking.handleWatchTime}
			/>
			{tracking.askTryFor === videoId && (
				<Card variant="amber" size="sm">
					<CardHeader>
						<CardTitle>{TRY_TITLE}</CardTitle>
						<CardDescription>{TRY_DESCRIPTION}</CardDescription>
					</CardHeader>
					<CardContent className="flex justify-end">
						<Button size="sm" variant="neutral" onClick={tracking.dismissTry}>
							I tried it
						</Button>
					</CardContent>
				</Card>
			)}
		</>
	);
}
