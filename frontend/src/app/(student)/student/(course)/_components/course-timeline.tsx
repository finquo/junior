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
	TimelineHeader,
	TimelineIndicator,
	TimelineItem,
	Timeline as TimelineRoot,
	TimelineSeparator,
	TimelineTitle,
} from "../../../_components/timeline";

type Modules = API_Returns["student"]["getCourseVideoGroups"];

export function CourseTimeline({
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
			{modules.map((module) => (
				<TimelineItem key={module.id} step={module.position}>
					<TimelineIndicator />
					<TimelineSeparator />
					<TimelineHeader>
						<TimelineTitle>
							<Link
								href={`/student/modules/${module.id}`}
								className="block rounded-base focus-visible:outline-2"
							>
								{`Module ${module.position}: ${module.name}`}
							</Link>
						</TimelineTitle>
					</TimelineHeader>
				</TimelineItem>
			))}
		</TimelineRoot>
	);
}
