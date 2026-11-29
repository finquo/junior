"use client";

import { PlaybackNotice, VideoPlayer } from "@/components/custom/video-player";
import { api } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";

export function StaffCourseVideoPlayer({ videoId }: { videoId: string }) {
	return (
		<LoadQuery
			label="Course video access"
			api={api.stream.playUrl.queryOptions({ input: { videoId } })}
		>
			{(playback) => {
				if (!playback.sourceUrl || !playback.manifestUrl) {
					return <PlaybackNotice reason="not_found" />;
				}

				return (
					<VideoPlayer
						sourceUrl={playback.sourceUrl}
						manifestUrl={playback.manifestUrl}
					/>
				);
			}}
		</LoadQuery>
	);
}
