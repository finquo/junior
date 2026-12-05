"use client";

import {
	Item,
	ItemContent,
	ItemDescription,
	ItemMedia,
	ItemTitle,
} from "design/ui/item";
import { ClapperboardIcon } from "lucide-react";
import type { API_Returns } from "@/lib/api";

type Video =
	API_Returns["student"]["getCourseVideoGroups"][number]["videos"][number];

export function VideoDetails({ video }: { video: Video }) {
	return (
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
	);
}
