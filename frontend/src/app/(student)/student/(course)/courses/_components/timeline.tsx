"use client";

import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "design/ui/empty";
import { ClapperboardIcon } from "lucide-react";
import Link from "next/link";
import type { API_Returns } from "@/lib/api";
import {
	TimelineContent,
	TimelineHeader,
	TimelineIndicator,
	TimelineItem,
	Timeline as TimelineRoot,
	TimelineSeparator,
	TimelineTitle,
} from "../../../../_components/timeline";
import { ModuleLockBadge } from "./module-lock";
import { ModuleProgress } from "./module-progress";
import { VideoItem } from "./video-item";

type Modules = API_Returns["student"]["getCourseVideoGroups"];

export function Timeline({
	courseId,
	modules,
}: {
	courseId: string;
	modules: Modules;
}) {
	if (modules.length === 0) {
		return (
			<Empty>
				<EmptyHeader>
					<EmptyMedia variant="icon">
						<ClapperboardIcon />
					</EmptyMedia>
					<EmptyTitle>Modules coming soon</EmptyTitle>
					<EmptyDescription>
						Your first module is on its way. Check back soon!
					</EmptyDescription>
				</EmptyHeader>
			</Empty>
		);
	}

	const activeStep =
		modules.find((module) => module.status === "upcoming")?.position ??
		modules.length + 1;

	return (
		<TimelineRoot className="p-0" value={activeStep}>
			{modules.map((module) => {
				const href =
					`/student/modules/${module.id}?courseId=${encodeURIComponent(courseId)}` as "/";

				return (
					<TimelineItem key={module.id} step={module.position}>
						<TimelineIndicator />
						<TimelineSeparator />
						<TimelineHeader>
							<TimelineTitle>
								<Link
									href={href}
									className="block rounded-base focus-visible:outline-2"
								>
									{`Module ${module.position}: ${module.name}`}
								</Link>
							</TimelineTitle>
							{module.locked && (
								<ModuleLockBadge
									locked={module.locked}
									unlockAt={module.unlockAt}
								/>
							)}
						</TimelineHeader>
						<TimelineContent className="pt-2">
							<ModuleProgress module={module} />
						</TimelineContent>
						<TimelineContent className="flex flex-row flex-wrap gap-3 pt-2">
							{module.videos.map((video) => (
								<VideoItem key={video.id} video={video} courseId={courseId} />
							))}
						</TimelineContent>
					</TimelineItem>
				);
			})}
		</TimelineRoot>
	);
}
