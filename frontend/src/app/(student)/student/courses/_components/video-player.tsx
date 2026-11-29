"use client";

import { useMutation } from "@tanstack/react-query";
import { PlaybackNotice, VideoPlayer } from "@/components/custom/video-player";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";

export function StudentCourseVideoPlayer({ videoId }: { videoId: string }) {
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
						sourceUrl={playback.sourceUrl}
						manifestUrl={playback.manifestUrl}
						onEnded={() => markWatched.mutate({ videoId })}
					/>
				);
			}}
		</LoadQuery>
	);
}
