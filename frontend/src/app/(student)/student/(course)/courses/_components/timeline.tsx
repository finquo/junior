"use client";

import { Button } from "design/ui/button";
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
	TimelineAction,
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
				const hasQuiz = module.quiz.length > 0;
				const quizStep = module.videos.length + 1;
				const completeStep = hasQuiz ? quizStep + 1 : quizStep;
				const activeItemStep =
					module.videos.find((video) => video.status !== "watched")?.position ??
					(hasQuiz && module.status !== "attended" ? quizStep : completeStep);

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
							<TimelineAction>
								{module.locked && (
									<ModuleLockBadge
										locked={module.locked}
										unlockAt={module.unlockAt}
									/>
								)}
							</TimelineAction>
						</TimelineHeader>
						<TimelineContent className="flex flex-row items-center gap-4">
							<ModuleProgress module={module} />
							<Button size="xs" render={<Link href={href} />}>
								View module
							</Button>
						</TimelineContent>
						{(module.videos.length > 0 || hasQuiz) && (
							<TimelineContent className="pt-2">
								<TimelineRoot className="p-0" value={activeItemStep}>
									{module.videos.map((video) => {
										const videoHref =
											`/student/videos/${video.id}?courseId=${encodeURIComponent(courseId)}` as "/";

										return (
											<TimelineItem key={video.id} step={video.position}>
												<TimelineIndicator />
												<TimelineSeparator />
												<TimelineHeader>
													<TimelineTitle>
														<Link
															href={videoHref}
															className="block rounded-base focus-visible:outline-2"
														>
															{video.name}
														</Link>
													</TimelineTitle>
												</TimelineHeader>
											</TimelineItem>
										);
									})}
									{hasQuiz && (
										<TimelineItem key="quiz" step={quizStep}>
											<TimelineIndicator />
											<TimelineSeparator />
											<TimelineHeader>
												<TimelineTitle>
													<Link
														href={href}
														className="block rounded-base focus-visible:outline-2"
													>
														Quiz
													</Link>
												</TimelineTitle>
											</TimelineHeader>
										</TimelineItem>
									)}
								</TimelineRoot>
							</TimelineContent>
						)}
					</TimelineItem>
				);
			})}
		</TimelineRoot>
	);
}
