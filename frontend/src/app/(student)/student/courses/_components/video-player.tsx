"use client";

import { useMutation } from "@tanstack/react-query";
import { PlaybackNotice, VideoPlayer } from "@/components/custom/video-player";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";

export function StudentCourseVideoPlayer({ videoId }: { videoId: string }) {
	const updateProgress = useMutation(
		api.student.updateVideoProgress.mutationOptions({
			onError: () => {
				// Progress is best-effort; playback should keep working.
			},
		}),
	);
	const markWatched = useMutation(
		api.student.markVideoWatched.mutationOptions({
			onError: () => {
				// Progress is best-effort; playback should keep working.
			},
		}),
	);

	return (
		<LoadQuery
			label="Course video access"
			api={api.student.getPlayback.queryOptions({
				input: { videoId },
				refetchOnWindowFocus: false,
			})}
			wrapper={(c) => (
				<Card size="xs">
					<CardContent>{c}</CardContent>
				</Card>
			)}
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
					<VideoPlayer
						key={videoId}
						sourceUrl={playback.sourceUrl}
						manifestUrl={playback.manifestUrl}
						initialProgress={playback.progress}
						onEnded={() => markWatched.mutate({ videoId })}
						onProgress={(progress) =>
							updateProgress.mutate({ videoId, progress })
						}
					/>
				);
			}}
		</LoadQuery>
	);
}
