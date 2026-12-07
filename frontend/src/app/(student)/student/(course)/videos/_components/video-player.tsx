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

	useEffect(() => {
		if (!completion) return;
		const t = window.setTimeout(() => setCompletion(null), 20000);
		return () => window.clearTimeout(t);
	}, [completion]);

	const showCompletion = (next: Completion) => {
		if (shown.current === videoId) return;
		shown.current = videoId;
		if (document.fullscreenElement != null) {
			toast.add({
				title: next.title,
				description: next.description,
				timeout: 20000,
			});
			return;
		}
		setCompletion(next);
	};

	const tracking = useVideoTracking({
		videoId,
		courseId: page?.courseId,
		onVideoCompleted: (result) => {
			const videoDone = (id: string) =>
				id === videoId ||
				module?.videos.find((v) => v.id === id)?.status === "watched";
			const moduleDone =
				result.moduleCompleted ||
				(module != null && module.videos.every((v) => videoDone(v.id)));
			const courseDone =
				moduleDone &&
				(page?.modules ?? []).every((m) =>
					m.id === module?.id ? true : m.status === "attended",
				);

			if (courseDone) {
				showCompletion({
					title: "Course completed!",
					description: "You finished this course. Great work!",
				});
				return;
			}
			if (moduleDone) {
				showCompletion({
					title: "Module completed!",
					description: `You finished "${module?.name ?? "this module"}". Keep going!`,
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
		<div className="space-y-4">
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
			{completion && (
				<Card variant="main" size="sm">
					<CardHeader>
						<CardTitle>{completion.title}</CardTitle>
						<CardDescription>{completion.description}</CardDescription>
					</CardHeader>
					<CardContent className="flex justify-end">
						<Button
							size="sm"
							variant="neutral"
							onClick={() => setCompletion(null)}
						>
							Continue
						</Button>
					</CardContent>
				</Card>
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
