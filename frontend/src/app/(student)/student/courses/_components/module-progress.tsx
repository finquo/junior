"use client";

import { useQuery } from "@tanstack/react-query";
import { RefreshCwIcon, TrophyIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemMedia,
	ItemTitle,
} from "@/components/ui/item";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";

type Group = API_Returns["student"]["getCourseVideoGroups"][number];

// A watched video counts as 100%, the rest count their partial progress.
export function getModuleProgress(module: Group) {
	const done = module.videos.filter((v) => v.status === "watched").length;
	const total = module.videos.reduce(
		(sum, video) => sum + (video.status === "watched" ? 100 : video.progress),
		0,
	);
	const percent =
		module.videos.length > 0 ? Math.round(total / module.videos.length) : 0;
	return { done, percent };
}

export function ModuleProgress({ module }: { module: Group }) {
	const { done, percent } = getModuleProgress(module);
	const count = module.videos.length;
	const label =
		percent >= 100
			? "All videos done. Great job!"
			: done === 0 && percent === 0
				? `${count} videos to watch`
				: `${done} of ${count} videos done`;

	return (
		<Item variant="muted" size="xs">
			<ItemContent>
				<ItemDescription>{label}</ItemDescription>
				<Progress aria-label="Module progress" value={percent} />
			</ItemContent>
			<ItemActions>
				<Badge variant={percent >= 100 ? "success" : "secondary"}>
					{percent}%
				</Badge>
			</ItemActions>
		</Item>
	);
}

export function CourseProgress({ modules }: { modules: Group[] }) {
	const videos = modules.flatMap((module) => module.videos);
	const watched = videos.filter((v) => v.status === "watched").length;
	const percent =
		videos.length > 0 ? Math.round((watched / videos.length) * 100) : 0;
	const title =
		percent >= 100 ? "You watched every video!" : "Your course progress";

	return (
		<Item variant="outline">
			<ItemMedia variant="icon">
				<TrophyIcon />
			</ItemMedia>
			<ItemContent>
				<ItemTitle>{title}</ItemTitle>
				<ItemDescription>
					{`${watched} of ${videos.length} videos watched`}
				</ItemDescription>
				<Progress aria-label="Course progress" value={percent} />
			</ItemContent>
			<ItemActions>
				<Badge variant={percent >= 100 ? "success" : "secondary"}>
					{percent}%
				</Badge>
			</ItemActions>
		</Item>
	);
}

// Same query key as the timeline, so a refetch here updates it in place.
export function RefreshModules({ courseId }: { courseId: string }) {
	const { refetch, isFetching } = useQuery(
		api.student.getCourseVideoGroups.queryOptions({ input: { courseId } }),
	);
	const icon = isFetching ? <Spinner /> : <RefreshCwIcon />;

	return (
		<Button
			variant="outline"
			size="sm"
			disabled={isFetching}
			onClick={() => refetch()}
		>
			{icon}
			Refresh
		</Button>
	);
}
