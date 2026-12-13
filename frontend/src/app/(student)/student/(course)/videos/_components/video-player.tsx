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
import { toast } from "design/ui/toast";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/hooks/api";
import { VideoPlayer } from "../../../../_components/video-player";
import { PopVideoDone } from "../../_components/pop/pop-video-done";
import { useAutoPlay } from "../../courses/_components/autoplay";
import {
	TRY_DESCRIPTION,
	TRY_TITLE,
	useVideoTracking,
} from "./use-video-tracking";
import { findNeighbors, videoHref } from "./video-neighbors";

type Completion = {
	title: string;
	description: string;
};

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
	const { nextVideo, module, video } = findNeighbors(
		page?.modules ?? [],
		videoId,
	);
	const [completion, setCompletion] = useState<Completion | null>(null);
	const shown = useRef<string | null>(null);

	useEffect(() => {
		void videoId;
		setCompletion(null);
	}, [videoId]);

	const showCompletion = (next: Completion) => {
		if (shown.current === videoId) return;
		shown.current = videoId;
		if (document.fullscreenElement != null) {
			toast.add({
				title: next.title,
				description: next.description,
				id: `completion-${videoId}`,
				timeout: 0,
				actionProps: {
					children: "Close",
					onClick: () => toast.close(`completion-${videoId}`),
				},
			});
			return;
		}
		setCompletion(next);
	};

	const tracking = useVideoTracking({
		videoId,
		onVideoCompleted: (result) => {
			if (result.courseCompleted) {
				showCompletion({
					title: "Course completed!",
					description: "You finished this course. Great work!",
				});
				return;
			}
			if (result.moduleCompleted) {
				showCompletion({
					title: "Module completed!",
					description: `You finished "${module?.name ?? "this module"}". Keep going!`,
				});
				return;
			}
			if (result.videosCompleted) {
				showCompletion({
					title: "All videos watched!",
					description: "Pass the module quiz to complete this module.",
				});
				return;
			}
			showCompletion({
				title: "Video completed!",
				description: `You finished "${video?.name ?? "this video"}". Nice work!`,
			});
		},
	});

	return (
		// Pop theme: Video.js reads its accent (play button, progress fill) from these.
		<div className="h-auto space-y-4 [--media-accent-color:var(--secondary)] [--media-accent-text-color:var(--secondary-foreground)]">
			<VideoPlayer
				key={videoId}
				sourceUrl={playback.sourceUrl}
				manifestUrl={playback.manifestUrl}
				initialProgress={playback.progress}
				tryAt={playback.tryAt}
				onTryAt={tracking.handleTryAt}
				autoPlay={autoPlay}
				onEnded={() => {
					tracking.markWatched();
					if (autoPlay && nextVideo) router.push(videoHref(nextVideo.id));
				}}
				onProgress={tracking.handleProgress}
				onWatchTime={tracking.handleWatchTime}
				blockForwardSeek={video?.status !== "watched"}
				onSeekBlocked={() =>
					toast.add({
						id: "seek-blocked",
						title: "Watch this part first 🙂",
						description: "You can skip ahead after the first watch.",
						timeout: 2500,
					})
				}
			/>
			{completion && (
				<PopVideoDone
					title={completion.title}
					description={completion.description}
					module={module}
					nextVideo={nextVideo}
					courseId={page?.courseId}
					onClose={() => setCompletion(null)}
				/>
			)}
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
		</div>
	);
}
