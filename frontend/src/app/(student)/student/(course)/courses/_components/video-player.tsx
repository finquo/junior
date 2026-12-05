"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "design/ui/button";
import { ButtonGroup } from "design/ui/button-group";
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
	ItemContent,
	ItemDescription,
	ItemGroup,
	ItemMedia,
	ItemTitle,
} from "design/ui/item";
import { Switch } from "design/ui/switch";
import { toast } from "design/ui/toast";
import {
	ClapperboardIcon,
	RotateCcwIcon,
	SkipBackIcon,
	SkipForwardIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { LoadQuery } from "../../../../_components/load-query";
import {
	PlaybackNotice,
	VideoPlayer,
} from "../../../../_components/video-player";
import { StudentStatsCard } from "../../../_components/student-stats-card";
import { TodayGoalCard } from "../../../_components/today-goal-card";
import { ModuleTimeline } from "../../_components/module-timeline";
import { useAutoPlay } from "./autoplay";

type Modules = API_Returns["student"]["getCourseVideoGroups"];
type Video = Modules[number]["videos"][number];

const TRY_TITLE = "Pause & Try";
const TRY_DESCRIPTION = "Did you try what your mentor told you in the video?";

export function StudentCourseVideoPlayer({
	video,
	courseId,
	module,
	modules,
}: {
	video: Video;
	courseId: string;
	module: Modules[number];
	modules: Modules;
}) {
	const router = useRouter();
	const { data: courses } = useQuery(api.student.getCourses.queryOptions());
	const videoId = video.id;
	const videos = modules.flatMap((module) => module.videos);
	const index = videos.findIndex((item) => item.id === videoId);
	const previousVideo = videos
		.slice(0, index)
		.reverse()
		.find((item) => item.canWatch);
	const nextVideo = videos
		.slice(index + 1)
		.find((item) => index >= 0 && item.canWatch);
	const continueVideo = videos.find(
		(item) =>
			item.id !== videoId &&
			item.canWatch &&
			item.progress > 0 &&
			item.progress < 100,
	);
	const videoHref = (id: string) =>
		`/student/videos/${id}?courseId=${encodeURIComponent(courseId)}` as "/";
	const { autoPlay, setAutoPlay } = useAutoPlay();
	const [askTryFor, setAskTryFor] = useState<string | null>(null);
	const tryDismissed = useRef<string | null>(null);
	const clickedVideo = useRef<string | null>(null);

	const recordPauseTry = useMutation(
		api.student.recordPauseTry.mutationOptions({
			onError: () => {
				// Activity tracking is best-effort; playback should keep working.
			},
		}),
	);

	const play = (id: string) => router.push(videoHref(id));
	const playNext = () => {
		if (nextVideo) play(nextVideo.id);
	};
	const dismissTry = () => {
		tryDismissed.current = videoId;
		setAskTryFor(null);
		recordPauseTry.mutate({ videoId });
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
						recordPauseTry.mutate({ videoId });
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
	const recordClick = useMutation(
		api.student.recordVideoClick.mutationOptions({
			onError: () => {
				// Activity tracking is best-effort; playback should keep working.
			},
		}),
	);
	const recordWatchTime = useMutation(
		api.student.recordWatchTime.mutationOptions({
			onError: () => {
				// Activity tracking is best-effort; playback should keep working.
			},
		}),
	);
	const handleProgress = (progress: number) => {
		if (clickedVideo.current !== videoId) {
			clickedVideo.current = videoId;
			recordClick.mutate({ videoId });
		}

		updateProgress.mutate({ videoId, progress });
	};

	return (
		<LoadQuery
			label="Course video access"
			api={api.student.getPlayback.queryOptions({
				input: { videoId },
				refetchOnWindowFocus: false,
			})}
			wrapper={(children) => (
				<div className="grid grid-cols-1 gap-4 md:grid-cols-2">{children}</div>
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
						<div>
							<div className="space-y-4">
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
									onProgress={handleProgress}
									onWatchTime={(seconds) =>
										recordWatchTime.mutate({ videoId, seconds })
									}
								/>
								<Item size={"sm"} variant={"main"} className="justify-between">
									<Field className="w-fit" orientation="horizontal">
										<FieldLabel htmlFor="course-autoplay">Auto play</FieldLabel>
										<Switch
											id="course-autoplay"
											checked={autoPlay}
											onCheckedChange={setAutoPlay}
										/>
									</Field>
									{continueVideo && (
										<Button
											size="sm"
											variant="neutral"
											render={<Link href={videoHref(continueVideo.id)} />}
										>
											<RotateCcwIcon />
											Continue learning
										</Button>
									)}
									<ButtonGroup>
										{previousVideo && (
											<Button
												size="sm"
												variant="neutral"
												render={<Link href={videoHref(previousVideo.id)} />}
											>
												<SkipBackIcon />
												Previous video
											</Button>
										)}
										{nextVideo && (
											<Button
												size="sm"
												variant="neutral"
												render={<Link href={videoHref(nextVideo.id)} />}
											>
												Next video
												<SkipForwardIcon />
											</Button>
										)}
									</ButtonGroup>
									<StudentStatsCard compact />
									<ItemGroup>
										{courses && <TodayGoalCard courses={courses} compact />}
									</ItemGroup>
								</Item>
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
							</div>
						</div>
						<div className="space-y-4">
							<Item orientation={"vertical"} variant={"main"}>
								<ItemMedia>
									<ClapperboardIcon />
								</ItemMedia>
								<ItemContent>
									<ItemTitle>{video.name}</ItemTitle>
								</ItemContent>
								{video.description && (
									<ItemDescription className="line-clamp-none w-full whitespace-pre-line">
										{video.description}
									</ItemDescription>
								)}
							</Item>
							<div className="ps-4">
								<ModuleTimeline
									courseId={courseId}
									module={module}
									nowPlayingVideoId={videoId}
								/>
							</div>
						</div>
					</>
				);
			}}
		</LoadQuery>
	);
}
