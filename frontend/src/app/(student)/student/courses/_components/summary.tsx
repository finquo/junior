"use client";

import { CirclePlayIcon, ClapperboardIcon, VideoIcon } from "lucide-react";
import { useQueryState } from "nuqs";
import { BadgeGroup } from "@/components/custom/badge-group";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import {
	Item,
	ItemActions,
	ItemContent,
	ItemDescription,
	ItemTitle,
} from "@/components/ui/item";
import { Progress } from "@/components/ui/progress";
import type { API_Returns } from "@/lib/api";
import { ModuleLockBadge } from "./module-lock";

type Modules = API_Returns["student"]["getCourseVideoGroups"];

export function SummaryView({ modules }: { modules: Modules }) {
	const [moduleId, setModuleId] = useQueryState("moduleId");
	const [videoId] = useQueryState("videoId");
	const selected =
		modules.find((module) => module.id === moduleId) ??
		modules.find((module) => module.videos.some((v) => v.id === videoId)) ??
		modules.find((module) => module.status === "upcoming") ??
		modules[0];

	if (modules.length === 0)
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

	return (
		<Accordion
			type="single"
			value={selected?.id}
			onValueChange={(value) => setModuleId(value || null)}
		>
			{modules.map((module) => {
				const isAttended = module.status === "attended";
				const isPlaying = module.videos.some((v) => v.id === videoId);
				const watchedTotal = module.videos.reduce(
					(total, video) =>
						total + (video.status === "watched" ? 100 : video.progress),
					0,
				);
				const moduleProgress =
					module.videos.length > 0 ? watchedTotal / module.videos.length : 0;
				const content =
					module.videos.length === 0 ? (
						<Empty>
							<EmptyHeader>
								<EmptyMedia variant="icon">
									<VideoIcon />
								</EmptyMedia>
								<EmptyTitle>Videos coming soon</EmptyTitle>
								<EmptyDescription>
									New videos for this module are on the way. Check back soon!
								</EmptyDescription>
							</EmptyHeader>
						</Empty>
					) : (
						<Item key={module.id} variant={"outline"}>
							<ItemContent>
								<ItemTitle>{module.name}</ItemTitle>
								<ItemDescription>{module.description}</ItemDescription>
							</ItemContent>
							<ItemActions>
								<Badge>Videos {module.videos.length}</Badge>
							</ItemActions>
							<Progress aria-label="Module progress" value={moduleProgress} />
						</Item>
					);

				return (
					<AccordionItem key={module.id} value={module.id}>
						<AccordionTrigger
							secondary={
								<BadgeGroup>
									{isPlaying && (
										<Badge variant="info">
											<CirclePlayIcon />
											Now playing
										</Badge>
									)}
									{isAttended ? (
										<Badge variant="success">Attended</Badge>
									) : (
										<ModuleLockBadge
											locked={module.locked}
											unlockAt={module.unlockAt}
										/>
									)}
								</BadgeGroup>
							}
						>
							Module {module.position}
						</AccordionTrigger>
						<AccordionContent>{content}</AccordionContent>
					</AccordionItem>
				);
			})}
		</Accordion>
	);
}
