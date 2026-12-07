"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "design/ui/toast";
import { useRef, useState } from "react";
import { api, refetchAPIs } from "@/hooks/api";

export const TRY_TITLE = "Pause & Try";
export const TRY_DESCRIPTION =
	"Did you try what your mentor told you in the video?";

export function useVideoTracking({
	videoId,
	courseId,
	onVideoCompleted,
}: {
	videoId: string;
	courseId?: string;
	onVideoCompleted?: (result: { moduleCompleted: boolean }) => void;
}) {
	const [askTryFor, setAskTryFor] = useState<string | null>(null);
	const tryDismissed = useRef<string | null>(null);
	const clickedVideo = useRef<string | null>(null);

	// Activity tracking is best-effort; playback should keep working on errors.
	const recordPauseTry = useMutation(
		api.student.recordPauseTry.mutationOptions({
			onSuccess: () => refetchAPIs([api.student.get.queryKey()]),
			onError: () => {},
		}),
	);
	const updateProgress = useMutation(
		api.student.updateVideoProgress.mutationOptions({
			onError: () => {},
		}),
	);
	const markWatchedMutation = useMutation(
		api.student.markVideoWatched.mutationOptions({
			onSuccess: (data) => {
				void refetchAPIs([
					api.student.getVideoPage.queryKey({ input: { videoId } }),
				]);
				if (courseId) {
					void refetchAPIs([
						api.student.getCourseVideoGroups.queryKey({
							input: { courseId },
						}),
						api.student.getCourseMeta.queryKey({ input: { courseId } }),
					]);
				}
				void refetchAPIs([api.student.getCourses.queryKey()]);
				onVideoCompleted?.({ moduleCompleted: data.moduleCompleted });
			},
			onError: () => {},
		}),
	);
	const recordClick = useMutation(
		api.student.recordVideoClick.mutationOptions({
			onError: () => {},
		}),
	);
	const recordWatchTime = useMutation(
		api.student.recordWatchTime.mutationOptions({
			onError: () => {},
		}),
	);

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

	const handleProgress = (progress: number) => {
		if (clickedVideo.current !== videoId) {
			clickedVideo.current = videoId;
			recordClick.mutate({ videoId });
		}

		updateProgress.mutate({ videoId, progress });
	};

	return {
		askTryFor,
		dismissTry,
		handlePauseAtTry,
		handleProgress,
		handleWatchTime: (seconds: number) =>
			recordWatchTime.mutate({ videoId, seconds }),
		markWatched: () => markWatchedMutation.mutate({ videoId }),
	};
}
