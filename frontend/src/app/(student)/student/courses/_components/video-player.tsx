"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { Field, FieldLabel } from "design/ui/field";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemMedia,
	ItemTitle,
} from "design/ui/item";
import { Switch } from "design/ui/switch";
import { toast } from "design/ui/toast";
import { ClapperboardIcon, RotateCcwIcon, SkipForwardIcon } from "lucide-react";
import { useQueryState } from "nuqs";
import { useRef, useState } from "react";
import { api, refetchAPIs } from "@/hooks/api";
import { LoadQuery } from "../../../_components/load-query";
import { PlaybackNotice, VideoPlayer } from "../../../_components/video-player";
import { useAutoPlay } from "./autoplay";

const TRY_TITLE = "Pause & Try";
const TRY_DESCRIPTION = "Did u try what mentor told u in vide?";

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
	const [askTryFor, setAskTryFor] = useState<string | null>(null);
	const tryDismissed = useRef<string | null>(null);
	const videos = modules.flatMap((module) => module.videos);
	const index = videos.findIndex((v) => v.id === videoId);
	const video = videos[index];
	const nextVideo = videos
		.slice(index + 1)
		.find((v) => index >= 0 && v.canWatch);
	// Same rule as the timeline's auto-resume: first started-but-unfinished video.
	const continueVideo = videos.find(
		(v) => v.id !== videoId && v.canWatch && v.progress > 0 && v.progress < 100,
	);

	// Clear the picked module so the timeline follows the new video's module.
	const play = (id: string) => {
		setModuleId(null);
		setVideoId(id);
	};
	const playNext = () => {
		if (nextVideo) play(nextVideo.id);
	};

	const dismissTry = () => {
		tryDismissed.current = videoId;
		setAskTryFor(null);
	};

	const handlePauseAtTry = (isFullscreen: boolean) => {
		if (tryDismissed.current === videoId) return;

		if (isFullscreen) {
			const id = `pause-try-${videoId}`;
			toast.add({
				id,
				title: TRY_TITLE,
				description: TRY_DESCRIPTION,
				timeout: 0,
				actionProps: {
					children: "I tried it",
					onClick: () => {
						tryDismissed.current = videoId;
						toast.close(id);
					},
				},
			});
			return;
		}

		setAskTryFor(videoId);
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
				<Card size="sm">
					<CardContent className="flex flex-col gap-4">{c}</CardContent>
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
							tryAt={playback.tryAt}
							onPauseAtTry={handlePauseAtTry}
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
							<Item>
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
								</ItemActions>
								{video.description && (
									<ItemDescription className="line-clamp-none w-full whitespace-pre-line">
										{video.description}
									</ItemDescription>
								)}
							</Item>
						)}
						{askTryFor === videoId && (
							<Card variant="amber" size="sm">
								<CardHeader>
									<CardTitle>{TRY_TITLE}</CardTitle>
									<CardDescription>{TRY_DESCRIPTION}</CardDescription>
								</CardHeader>
								<CardContent className="flex justify-end">
									<Button size="sm" variant="neutral" onClick={dismissTry}>
										I tried it
									</Button>
								</CardContent>
							</Card>
						)}
						{(nextVideo || continueVideo) && (
							<Item>
								<ItemActions>
									{continueVideo && (
										<Button
											size="sm"
											variant="amber"
											onClick={() => play(continueVideo.id)}
										>
											<RotateCcwIcon />
											Continue learning
										</Button>
									)}
									{nextVideo && (
										<Button size="sm" onClick={playNext}>
											Next video
											<SkipForwardIcon />
										</Button>
									)}
								</ItemActions>
							</Item>
						)}
					</>
				);
			}}
		</LoadQuery>
	);
}
