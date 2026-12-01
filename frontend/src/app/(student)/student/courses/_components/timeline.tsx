"use client";

import { useMutation } from "@tanstack/react-query";
import { ClapperboardIcon, ListChecksIcon, VideoIcon } from "lucide-react";
import { useQueryState } from "nuqs";
import { useEffect, useRef, useState } from "react";
import { sileo as toast } from "sileo";
import {
	TimelineAction,
	TimelineContent,
	TimelineHeader,
	TimelineIndicator,
	TimelineItem,
	Timeline as TimelineRoot,
	TimelineSeparator,
	TimelineTitle,
} from "@/components/reui/timeline";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "@/components/ui/empty";
import { api, refetchAPIs } from "@/hooks/api";
import { LoadQuery } from "@/hooks/load";
import type { API_Returns } from "@/lib/api";
import { ModuleLockBadge } from "./module-lock";
import { QuizAnswerForm } from "./quiz";
import { ModuleLockedItem, VideoItem } from "./video-item";

type Modules = API_Returns["student"]["getCourseVideoGroups"];
type Group = Modules[number];
type QuizQuestion = Group["quiz"][number];

function ModuleQuizForm({
	moduleId,
	questions,
	answerCount,
}: {
	moduleId: string;
	questions: QuizQuestion[];
	answerCount: number;
}) {
	const submit = useMutation(
		api.core.module.quizSubmit.mutationOptions({
			onSuccess: () => {
				void refetchAPIs([
					api.core.module.quizAnswers.queryKey({ input: { moduleId } }),
				]);
				toast.success({ title: "Answers submitted" });
			},
			onError: (error) =>
				toast.error({
					title: "Could not submit answers",
					description: error.message,
				}),
		}),
	);

	return (
		<QuizAnswerForm
			questions={questions}
			onSubmit={(answers) =>
				submit.mutateAsync({
					moduleId,
					answers,
				})
			}
		/>
	);
}

function ModuleQuizDialog({
	moduleId,
	quiz,
	children,
}: {
	moduleId: string;
	quiz: QuizQuestion[];
	children: React.ReactElement;
}) {
	return (
		<Dialog>
			<DialogTrigger asChild>{children}</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Module Quiz</DialogTitle>
					<DialogDescription>
						Answer the questions for this module.
					</DialogDescription>
				</DialogHeader>
				<LoadQuery
					label="Quiz answers"
					api={api.core.module.quizAnswers.queryOptions({
						input: { moduleId },
					})}
					empty={() => (
						<ModuleQuizForm
							moduleId={moduleId}
							questions={quiz}
							answerCount={0}
						/>
					)}
				>
					{() => (
						<Alert>
							<AlertTitle>
								Submitted <Badge variant="success">Saved</Badge>
							</AlertTitle>
							<AlertDescription>
								Mentor will check your anwsers soon
							</AlertDescription>
						</Alert>
					)}
				</LoadQuery>
			</DialogContent>
		</Dialog>
	);
}

export function Timeline({ modules }: { modules: Modules }) {
	const [moduleId] = useQueryState("moduleId");
	const [videoId, setVideoId] = useQueryState("videoId");
	const [peekId, setPeekId] = useState<string | null>(null);
	const peekTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
	const selected =
		modules.find((module) => module.id === moduleId) ??
		modules.find((module) => module.videos.some((v) => v.id === videoId)) ??
		modules.find((module) => module.status === "upcoming") ??
		modules[0];

	// Resume the first started-but-unfinished video when the course loads
	// without a video in the URL (first visit or after switching course).
	useEffect(() => {
		if (videoId) return;
		const resume = modules
			.flatMap((module) => module.videos)
			.find(
				(video) => video.canWatch && video.progress > 0 && video.progress < 100,
			);
		if (resume) void setVideoId(resume.id);
	}, [modules, videoId, setVideoId]);

	const peek = (id: string) => {
		clearTimeout(peekTimer.current);
		setPeekId(id);
		peekTimer.current = setTimeout(() => setPeekId(null), 5000);
	};
	const activeStep =
		modules.find((module) => module.status === "upcoming")?.position ??
		modules.length + 1;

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
		<div>
			<TimelineRoot className="p-0" value={activeStep}>
				{modules.map((module) => {
					const isAttended = module.status === "attended";
					const isSelected = module.id === selected?.id;
					const isOpen = isSelected || module.id === peekId;
					const emptyState =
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
						) : null;
					const statusAction = isAttended ? (
						<Badge variant="success">Attended</Badge>
					) : (
						<ModuleLockBadge
							locked={module.locked}
							unlockAt={module.unlockAt}
						/>
					);
					const quizAction =
						isAttended && module.quiz.length > 0 ? (
							<ModuleQuizDialog moduleId={module.id} quiz={module.quiz}>
								<Button size="sm">
									<ListChecksIcon />
									Quiz
								</Button>
							</ModuleQuizDialog>
						) : null;

					return (
						<TimelineItem key={module.id} step={module.position}>
							<TimelineIndicator />
							<TimelineSeparator />
							<TimelineHeader>
								<TimelineTitle asChild>
									<button
										type="button"
										className="cursor-pointer text-start"
										aria-expanded={isOpen}
										onClick={() => peek(module.id)}
									>
										{`Module ${module.position}: ${module.name}`}
									</button>
								</TimelineTitle>
								{(isAttended || module.locked) && (
									<TimelineAction>
										{statusAction}
										{quizAction}
									</TimelineAction>
								)}
							</TimelineHeader>
							{isOpen && emptyState && (
								<TimelineContent>{emptyState}</TimelineContent>
							)}
							{isOpen && !emptyState && (
								<TimelineContent className="flex flex-row flex-wrap gap-3 pt-2">
									{module.locked && (
										<ModuleLockedItem unlockAt={module.unlockAt} />
									)}
									{module.videos.map((video) => (
										<VideoItem key={video.id} video={video} />
									))}
								</TimelineContent>
							)}
						</TimelineItem>
					);
				})}
			</TimelineRoot>
		</div>
	);
}
