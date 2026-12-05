import type { API_Returns } from "@/lib/api";

type Modules = API_Returns["student"]["getVideoPage"]["modules"];

export function videoHref(id: string) {
	return `/student/videos/${id}` as "/";
}

export function findNeighbors(modules: Modules, videoId: string) {
	const videos = modules.flatMap((module) => module.videos);
	const index = videos.findIndex((item) => item.id === videoId);
	const module = modules.find((item) =>
		item.videos.some((video) => video.id === videoId),
	);
	const video = module?.videos.find((item) => item.id === videoId);
	const previousVideo =
		index > 0
			? videos
					.slice(0, index)
					.reverse()
					.find((item) => item.canWatch)
			: undefined;
	const nextVideo =
		index >= 0
			? videos.slice(index + 1).find((item) => item.canWatch)
			: undefined;
	const continueVideo = videos.find(
		(item) =>
			item.id !== videoId &&
			item.canWatch &&
			item.progress > 0 &&
			item.progress < 100,
	);

	return { module, video, previousVideo, nextVideo, continueVideo };
}
