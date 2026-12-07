"use client";

import { Badge } from "design/ui/badge";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemMedia,
	ItemTitle,
} from "design/ui/item";
import { ClapperboardIcon } from "lucide-react";
import type { API_Returns } from "@/lib/api";
import { formatVideoDuration } from "@/lib/utils";

type Video =
	API_Returns["student"]["getCourseVideoGroups"][number]["videos"][number];

export function VideoDetails({ video }: { video: Video }) {
	const durationLabel = formatVideoDuration(video.duration);

	return (
		<Item className="gap-2" orientation={"vertical"} variant={"main"}>
			<ItemMedia>
				<ClapperboardIcon />
			</ItemMedia>
			<ItemContent>
				<ItemTitle className="font-bold">{video.name}</ItemTitle>
			</ItemContent>
			{video.description && (
				<ItemDescription className="line-clamp-none w-full whitespace-pre-line">
					{video.description}
				</ItemDescription>
			)}
			{durationLabel && (
				<ItemActions>
					<Badge variant="neutral">{durationLabel}</Badge>
				</ItemActions>
			)}
		</Item>
	);
}
