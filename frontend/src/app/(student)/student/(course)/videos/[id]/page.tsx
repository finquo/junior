"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { api } from "@/hooks/api";
import { LoadQuery } from "../../../../_components/load-query";
import {
	StudentErrorCard,
	StudentStateCard,
} from "../../../../_components/state-card";
import { PlaybackNotice } from "../../../../_components/video-player";
import { ModuleLockedItem } from "../../courses/_components/module-lock";
import { VideoDetails } from "../_components/video-details";
import { findNeighbors } from "../_components/video-neighbors";
import { StudentVideoPlayer } from "../_components/video-player";

function LockedVideo({ videoId }: { videoId: string }) {
	const { data } = useQuery(
		api.student.getVideoPage.queryOptions({ input: { videoId } }),
	);
	const module = findNeighbors(data?.modules ?? [], videoId).module;
	if (!module?.locked) return <PlaybackNotice reason="locked" />;

	return <ModuleLockedItem module={module} />;
}

export default function Page() {
	const id = useParams<{ id: string }>().id;

	return (
		<>
			<LoadQuery
				label="Course video access"
				skeleton={{ className: "aspect-video w-full" }}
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
						if (playback.reason === "locked")
							return <LockedVideo videoId={id} />;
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
				skeleton={{ className: "h-40 w-full" }}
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
