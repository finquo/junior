"use client";

import { Badge } from "design/ui/badge";
import { Button } from "design/ui/button";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "design/ui/empty";
import { ArrowUpRightIcon, ClapperboardIcon } from "lucide-react";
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
} from "../../../_components/timeline";
import { CourseCertificateDialog } from "../courses/_components/certificate-dialog";
import { CourseQuizItem } from "../courses/_components/course-quiz-item";
import { ModuleLockBadge } from "../courses/_components/module-lock";
import { ModuleProgress } from "../courses/_components/module-progress";
import { ModuleTimeline } from "./module-timeline";

type Modules = API_Returns["student"]["getCourseVideoGroups"];

export function Timeline({
	courseId,
	modules,
	quiz = [],
	completed = false,
	enrollmentId,
}: {
	enrollmentId?: string;
	courseId: string;
	modules: Modules;
	quiz?: Modules[number]["quiz"];
	completed?: boolean;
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

	const firstUpcoming =
		modules.find((module) => module.status === "upcoming")?.position ??
		modules.length + 1;

	const allModulesDone = modules.every(
		(module) => module.status === "attended",
	);
	const hasCourseQuiz = quiz.length > 0;
	const quizStep = modules.length + 1;
	const completeStep = hasCourseQuiz ? quizStep + 1 : quizStep;
	const doneStep = allModulesDone ? quizStep : firstUpcoming;
	const activeStep = completed ? completeStep : doneStep;

	return (
		<TimelineRoot className="p-0" value={activeStep}>
			{modules.map((module) => {
				return (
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
							<TimelineAction>
								{module.locked && (
									<ModuleLockBadge
										locked={module.locked}
										unlockAt={module.unlockAt}
									/>
								)}
							</TimelineAction>
						</TimelineHeader>
						<TimelineContent
							className="flex flex-col gap-2 md:flex-row md:gap-4"
							render={<Link href={`/student/modules/${module.id}`} />}
						>
							<ModuleProgress module={module} />
							<Button size={"sm"} className={"h-14"}>
								View module
								<ArrowUpRightIcon />
							</Button>
						</TimelineContent>
						{(module.videos.length > 0 || module.quiz.length > 0) && (
							<TimelineContent className="ps-2 pt-3">
								<ModuleTimeline courseId={courseId} module={module} />
							</TimelineContent>
						)}
					</TimelineItem>
				);
			})}
			{hasCourseQuiz && (
				<TimelineItem step={quizStep}>
					<TimelineIndicator />
					<TimelineSeparator />
					<TimelineHeader>
						<TimelineTitle>Course quiz</TimelineTitle>
					</TimelineHeader>
					{allModulesDone && (
						<TimelineContent className="pt-3">
							<CourseQuizItem courseId={courseId} quiz={quiz} canAttempt />
						</TimelineContent>
					)}
				</TimelineItem>
			)}
			<TimelineItem step={completeStep}>
				<TimelineIndicator />
				<TimelineHeader>
					<TimelineTitle>Course Completed</TimelineTitle>
					{completed && (
						<TimelineAction>
							<Badge variant="main">Completed</Badge>
						</TimelineAction>
					)}
				</TimelineHeader>
				{completed && enrollmentId && (
					<TimelineContent className="pt-3">
						<CourseCertificateDialog
							enrollmentId={enrollmentId}
							label="View certificate"
						/>
					</TimelineContent>
				)}
			</TimelineItem>
		</TimelineRoot>
	);
}
