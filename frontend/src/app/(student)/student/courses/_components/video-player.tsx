"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { ClapperboardIcon, SkipForwardIcon } from "lucide-react";
import { useQueryState } from "nuqs";
import { PlaybackNotice, VideoPlayer } from "@/components/custom/video-player";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import { api, refetchAPIs } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";
import { useAutoPlay } from "./autoplay";

export function StudentCourseVideoPlayer({
	videoId,
	courseId,
}: {
	videoId: string;
	courseId: string;
}) {
	const { data: modules = [] } = useQuery(
		api.student.getCourseVideoGroups.queryOptions({ input: { courseId } }),
	);
	const [, setVideoId] = useQueryState("videoId");
	const [, setModuleId] = useQueryState("moduleId");
	const { autoPlay, setAutoPlay } = useAutoPlay();
	const videos = modules.flatMap((module) => module.videos);
	const index = videos.findIndex((v) => v.id === videoId);
	const video = videos[index];
	const nextVideo = videos
		.slice(index + 1)
		.find((v) => index >= 0 && v.canWatch);

	// Clear the picked module so the timeline follows the next video's module.
	const playNext = () => {
		if (!nextVideo) return;
		setModuleId(null);
		setVideoId(nextVideo.id);
	};
	const updateProgress = useMutation(
		api.student.updateVideoProgress.mutationOptions({
			onError: () => {
				// Progress is best-effort; playback should keep working.
			},
		}),
	);
	const markWatched = useMutation(
		api.student.markVideoWatched.mutationOptions({
			// A finished video can unlock the next module.
			onSuccess: () => {
				void refetchAPIs([
					api.student.getCourseVideoGroups.queryKey({ input: { courseId } }),
				]);
			},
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
					<>
						<VideoPlayer
							key={videoId}
							sourceUrl={playback.sourceUrl}
							manifestUrl={playback.manifestUrl}
							initialProgress={playback.progress}
							autoPlay={autoPlay}
							onEnded={() => {
								markWatched.mutate({ videoId });
								if (autoPlay) playNext();
							}}
							onProgress={(progress) =>
								updateProgress.mutate({ videoId, progress })
							}
						/>
						{video && (
							<Item variant="outline">
								<ItemMedia variant="icon">
									<ClapperboardIcon />
								</ItemMedia>
								<ItemContent>
									<ItemTitle>{video.name}</ItemTitle>
								</ItemContent>
								<ItemActions>
									<Field orientation="horizontal">
										<Switch
											id="course-autoplay"
											checked={autoPlay}
											onCheckedChange={setAutoPlay}
										/>
										<FieldLabel htmlFor="course-autoplay">Auto play</FieldLabel>
									</Field>
									{nextVideo && (
										<Button size="sm" onClick={playNext}>
											Next video
											<SkipForwardIcon />
										</Button>
									)}
								</ItemActions>
								{video.description && (
									<ItemDescription className="line-clamp-none w-full whitespace-pre-line">
										{video.description}
									</ItemDescription>
								)}
							</Item>
						)}
					</>
				);
			}}
		</LoadQuery>
	);
}
