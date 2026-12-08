"use client";

import { useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import { Button } from "design/ui/button";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "design/ui/collapsible";
import { Skeleton } from "design/ui/skeleton";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import Link from "next/link";
import { Fragment, useState } from "react";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";

type Module = API_Returns["student"]["getCourseVideoGroups"][number];
type State = "done" | "now" | "next" | "soon";

// Colour is never the only signal: done has a tick, coming soon is dashed.
const dotStyles: Record<State, string> = {
	done: "bg-chart-5 text-black",
	now: "bg-main text-main-foreground shadow-shadow",
	next: "bg-background text-foreground",
	soon: "border-dashed border-foreground/40 text-foreground/40",
};

const legend: Record<State, string> = {
	done: "Done",
	now: "Now",
	next: "Up next",
	soon: "Coming soon",
};

function isEmpty(module: Module) {
	return module.videos.length === 0 && module.quiz.length === 0;
}

function getState(module: Module, currentId: string): State {
	if (isEmpty(module)) return "soon";
	if (module.id === currentId) return "now";
	if (module.status === "attended") return "done";
	return "next";
}

function getRowLabel(module: Module, state: State) {
	const total = module.videos.length;
	if (state === "soon") return legend.soon;
	if (state === "done") return legend.done;
	if (total === 0) return "Quiz";
	if (state === "now") return `${total - module.videosLeft} of ${total} done`;
	return `${total} lessons`;
}

function getLeftLabel(module: Module) {
	if (module.videosLeft > 0) return `${module.videosLeft} left in this module`;
	if (module.quizState === "todo") return "Quiz left";
	if (module.quizState === "retake") return "Retake the quiz";
	if (module.quizState === "review") return "Quiz in review";
	return "Module complete";
}

function Dot({ position, state }: { position: number; state: State }) {
	const content =
		state === "done" ? <CheckIcon className="size-4" /> : position;

	return (
		<span
			className={cn(
				"flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-border font-heading text-xs sm:size-9 sm:text-sm",
				dotStyles[state],
			)}
		>
			{content}
		</span>
	);
}

function Lessons({ module, videoId }: { module: Module; videoId?: string }) {
	const open = module.videos.findIndex((video) => video.id === videoId);
	const unwatched = module.videos.findIndex(
		(video) => video.status !== "watched",
	);
	const resume = unwatched >= 0 ? unwatched : module.videos.length - 1;
	const active = open >= 0 ? open : resume;

	return (
		<div className="flex flex-col gap-2 rounded-base border-2 border-border bg-background p-3">
			<div className="flex flex-wrap justify-between gap-2 text-sm">
				<span>
					Lesson <b>{active + 1}</b> of {module.videos.length}
				</span>
				<span className="font-heading">{getLeftLabel(module)}</span>
			</div>
			<div aria-hidden="true" className="flex gap-1">
				{module.videos.map((video, index) => (
					<span
						key={video.id}
						className={cn(
							"h-3 flex-1 rounded-full border-2 border-border bg-secondary-background",
							video.status === "watched" && "bg-chart-5",
							index === active && "bg-main",
						)}
					/>
				))}
			</div>
		</div>
	);
}

/** Detailed course progress. Pass `videoId` on video pages, else `courseId`. */
export function CourseRoadmap({
	courseId = "",
	videoId,
}: {
	courseId?: string;
	videoId?: string;
}) {
	const [open, setOpen] = useState(false);
	const videoPage = useQuery(
		api.student.getVideoPage.queryOptions({
			input: { videoId: videoId ?? "" },
			enabled: !!videoId,
		}),
	);
	const groups = useQuery(
		api.student.getCourseVideoGroups.queryOptions({
			input: { courseId },
			enabled: !videoId,
		}),
	);

	const query = videoId ? videoPage : groups;
	if (query.isPending) return <Skeleton className="h-48 w-full" />;

	const modules = (videoId ? videoPage.data?.modules : groups.data) ?? [];
	const filled = modules.filter((module) => !isEmpty(module));
	const current =
		filled.find((module) =>
			module.videos.some((video) => video.id === videoId),
		) ??
		filled.find((module) => module.status !== "attended") ??
		filled.at(-1);
	if (!current) return null;

	const videos = modules.flatMap((module) => module.videos);
	const watched = videos.filter((video) => video.status === "watched").length;
	const percent = Math.round((watched / Math.max(videos.length, 1)) * 100);
	const toggleLabel = open ? "Hide modules" : "See all modules";

	return (
		<Card size="sm">
			<CardHeader>
				<CardDescription className="font-heading text-main uppercase">
					Module {current.position} of {modules.length}
				</CardDescription>
				<CardTitle className="text-lg">{current.name}</CardTitle>
				<CardAction className="rounded-base border-2 border-border bg-background px-3 py-1 text-center">
					<div className="font-heading text-lg">{percent}%</div>
					<div className="text-xs">done</div>
				</CardAction>
			</CardHeader>
			<CardContent className="flex flex-col gap-4">
				<div className="flex items-center overflow-x-auto p-1">
					{modules.map((module, index) => (
						<Fragment key={module.id}>
							{index > 0 && (
								<span className="h-0.5 min-w-1 flex-1 bg-foreground/20" />
							)}
							<Dot
								position={module.position}
								state={getState(module, current.id)}
							/>
						</Fragment>
					))}
				</div>
				{current.videos.length > 0 && (
					<Lessons module={current} videoId={videoId} />
				)}
				<Collapsible open={open} onOpenChange={setOpen}>
					<CollapsibleTrigger
						render={<Button size="sm" variant="neutral" className="w-fit" />}
					>
						{toggleLabel}
						<ChevronDownIcon className={cn(open && "rotate-180")} />
					</CollapsibleTrigger>
					<CollapsibleContent>
						<ul className="mt-3 divide-y-2 divide-foreground/10">
							{modules.map((module) => {
								const state = getState(module, current.id);
								const row = (
									<>
										<Dot position={module.position} state={state} />
										<span className="flex-1 font-heading text-sm">
											{module.name}
										</span>
										<span className="text-xs">
											{getRowLabel(module, state)}
										</span>
									</>
								);

								return (
									<li key={module.id}>
										{state === "soon" && (
											<div className="flex items-center gap-3 py-2 opacity-60">
												{row}
											</div>
										)}
										{state !== "soon" && (
											<Link
												href={`/student/modules/${module.id}` as "/"}
												className="flex items-center gap-3 rounded-base py-2 focus-visible:outline-2"
											>
												{row}
											</Link>
										)}
									</li>
								);
							})}
						</ul>
					</CollapsibleContent>
				</Collapsible>
				<div className="flex flex-wrap gap-4 text-xs">
					{Object.entries(legend).map(([state, label]) => (
						<span key={state} className="flex items-center gap-1.5">
							<span
								className={cn(
									"size-3 rounded-full border-2 border-border",
									dotStyles[state as State],
								)}
							/>
							{label}
						</span>
					))}
				</div>
			</CardContent>
		</Card>
	);
}
