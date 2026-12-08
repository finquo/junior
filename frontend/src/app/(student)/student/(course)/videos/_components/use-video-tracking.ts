"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "design/ui/toast";
import { useRef, useState } from "react";
import { api } from "@/hooks/api";
import { refreshProgress } from "../../_components/refresh-progress";

export const TRY_TITLE = "Pause & Try";
export const TRY_DESCRIPTION =
	"Did you try what your mentor told you in the video?";

export function useVideoTracking({
	videoId,
	onVideoCompleted,
}: {
	videoId: string;
	onVideoCompleted?: (result: {
		videosCompleted: boolean;
		moduleCompleted: boolean;
		courseCompleted: boolean;
	}) => void;
}) {
	const [askTryFor, setAskTryFor] = useState<string | null>(null);
	const tryShown = useRef<string | null>(null);
	const clickedVideo = useRef<string | null>(null);

	// Activity tracking is best-effort; playback should keep working on errors.
	const recordPauseTry = useMutation(
		api.student.recordPauseTry.mutationOptions({
			onSuccess: refreshProgress,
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
				refreshProgress();
				if (data.success) onVideoCompleted?.(data);
			},
			onError: (error) =>
				toast.add({
					title: "Could not save your progress",
					description: error.message,
					type: "error",
				}),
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
		setAskTryFor(null);
		recordPauseTry.mutate({ videoId });
	};

	const handleTryAt = (isFullscreen: boolean) => {
		// Called on every time update, so the prompt is raised only once.
		if (tryShown.current === videoId) return;
		tryShown.current = videoId;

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
		handleTryAt,
		handleProgress,
		handleWatchTime: (seconds: number) =>
			recordWatchTime.mutate({ videoId, seconds }),
		markWatched: () => markWatchedMutation.mutate({ videoId }),
	};
}
