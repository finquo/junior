"use client";

import { useParams } from "next/navigation";
import { api } from "@/hooks/api";
import { LoadQuery } from "../../../../_components/load-query";
import {
	StudentErrorCard,
	StudentStateCard,
} from "../../../../_components/state-card";
import { PlaybackNotice } from "../../../../_components/video-player";
import { VideoDetails } from "../_components/video-details";
import { findNeighbors } from "../_components/video-neighbors";
import { StudentVideoPlayer } from "../_components/video-player";

export default function Page() {
	const id = useParams<{ id: string }>().id;

	return (
		<>
			<LoadQuery
				label="Course video access"
				api={api.student.getPlayback.queryOptions({
					input: { videoId: id },
					refetchOnWindowFocus: false,
				})}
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
						<StudentVideoPlayer
							videoId={id}
							playback={{
								sourceUrl: playback.sourceUrl,
								manifestUrl: playback.manifestUrl,
								progress: playback.progress,
								tryAt: playback.tryAt,
							}}
						/>
					);
				}}
			</LoadQuery>
			<LoadQuery
				label="Course videos"
				api={api.student.getVideoPage.queryOptions({
					input: { videoId: id },
				})}
				empty={() => (
					<StudentStateCard
						title="Video not found"
						description="This video is not available in this course."
					/>
				)}
				error={() => (
					<StudentErrorCard
						title="We couldn't load this video"
						description="Please try again in a moment."
					/>
				)}
			>
				{(page) => {
					const { video } = findNeighbors(page.modules, id);
					if (!video) {
						return (
							<StudentStateCard
								title="Video not found"
								description="This video is not available in this course."
							/>
						);
					}

					return <VideoDetails video={video} />;
				}}
			</LoadQuery>
		</>
	);
}
