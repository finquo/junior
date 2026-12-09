"use client";

import { api } from "@/hooks/api";
import { LoadQuery } from "../../../../_components/load-query";
import { ModuleTimeline } from "../../_components/module-timeline";
import { findNeighbors } from "./video-neighbors";

export function VideoTimeline({ videoId }: { videoId: string }) {
	return (
		<LoadQuery
			label="Course videos"
			skeleton={{ className: "h-14 w-full", count: 4 }}
			errorWrapper={(c) => <div className="flex flex-col gap-3">{c}</div>}
			api={api.student.getVideoPage.queryOptions({ input: { videoId } })}
		>
			{(page) => {
				const { module } = findNeighbors(page.modules, videoId);

				if (!module) return null;

				return (
					<div className="ps-4">
						<ModuleTimeline
							courseId={page.courseId}
							module={module}
							nowPlayingVideoId={videoId}
						/>
					</div>
				);
			}}
		</LoadQuery>
	);
}
