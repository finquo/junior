"use client";

import { Badge } from "design/ui/badge";
import { Button } from "design/ui/button";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemMedia,
	ItemTitle,
} from "design/ui/item";
import { ClapperboardIcon, MessageSquarePlusIcon } from "lucide-react";
import { formatSeconds } from "utils";
import type { API_Returns } from "@/lib/api";
import { formatVideoDuration } from "@/lib/utils";
import { BadgeGroup } from "../../../../_components/badge-group";
import { FeedbackDialog } from "../../../../_components/feedback-dialog";

type Video =
	API_Returns["student"]["getCourseVideoGroups"][number]["videos"][number];

export function VideoDetails({ video }: { video: Video }) {
	const durationLabel = formatVideoDuration(video.duration);
	const tryAtLabel = video.tryAt != null ? formatSeconds(video.tryAt) : null;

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
			<ItemActions className="w-full justify-between">
				{(durationLabel || tryAtLabel) && (
					<BadgeGroup>
						{durationLabel && <Badge variant="neutral">{durationLabel}</Badge>}
						{tryAtLabel && (
							<Badge variant="neutral">Pause & Try at {tryAtLabel}</Badge>
						)}
					</BadgeGroup>
				)}
				<FeedbackDialog type="media" reference={`video:${video.id}`}>
					<Button size="xs" variant="neutral">
						<MessageSquarePlusIcon />
						Feedback
					</Button>
				</FeedbackDialog>
			</ItemActions>
		</Item>
	);
}
