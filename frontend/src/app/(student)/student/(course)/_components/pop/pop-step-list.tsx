"use client";

import { cn } from "cn";
import { Badge } from "design/ui/badge";
import { CheckIcon, FlagIcon, LockIcon, PlayIcon } from "lucide-react";
import Link from "next/link";
import { formatVideoDuration } from "@/lib/utils";
import { videoHref } from "../../videos/_components/video-neighbors";
import {
	nextStep,
	type PopModule,
	type PopVideo,
	type QuizStage,
	quizHref,
	quizStage,
	type StepStage,
	videoStage,
} from "./pop-state";

const ICON_CLASS: Record<StepStage, string> = {
	done: "bg-success text-secondary-foreground",
	next: "bg-secondary text-secondary-foreground",
	open: "bg-secondary-background",
	locked: "bg-foreground/10 text-foreground/50",
};

const QUIZ_STEP: Record<QuizStage, StepStage> = {
	locked: "locked",
	ready: "next",
	retake: "next",
	review: "open",
	passed: "done",
};

const QUIZ_META: Record<QuizStage, string> = {
	locked: "Watch all the videos to open the quiz",
	ready: "Get every answer right to pass",
	retake: "Try again. Your right answers are saved",
	review: "Your mentor is checking your answers",
	passed: "Passed! ⭐",
};

function StepIcon({ stage, label }: { stage: StepStage; label: string }) {
	if (stage === "done") return <CheckIcon className="size-5" strokeWidth={3} />;
	if (stage === "locked") return <LockIcon className="size-4" />;
	if (stage === "next") return <PlayIcon className="size-5" />;
	return <span className="font-heading">{label}</span>;
}

function StepRow({
	href,
	stage,
	label,
	title,
	meta,
}: {
	href: string;
	stage: StepStage;
	label: string;
	title: string;
	meta: string | null;
}) {
	const body = (
		<>
			<span
				className={cn(
					"flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-border",
					ICON_CLASS[stage],
				)}
			>
				<StepIcon stage={stage} label={label} />
			</span>
			<span className="flex min-w-0 flex-1 flex-col">
				<span className="line-clamp-2 font-heading leading-tight">{title}</span>
				{meta && <span className="text-foreground/70 text-sm">{meta}</span>}
			</span>
			{stage === "next" && <Badge variant="amber">Up next</Badge>}
		</>
	);
	const rowClass = cn(
		"flex min-h-16 items-center gap-3 rounded-base border-2 border-border bg-secondary-background p-3",
		stage === "next" && "shadow-shadow",
		stage === "locked" && "opacity-60",
	);

	if (stage === "locked") return <li className={rowClass}>{body}</li>;

	return (
		<li>
			<Link href={href as "/"} className={rowClass}>
				{body}
			</Link>
		</li>
	);
}

function videoMeta(video: PopVideo) {
	const length = formatVideoDuration(video.duration);
	const partly = video.status !== "watched" && video.progress > 0;
	if (partly && length) return `${length} · ${video.progress}% watched`;
	if (partly) return `${video.progress}% watched`;
	return length;
}

/** Module screen: videos in order, then the quiz, each with one clear state. */
export function PopStepList({ module }: { module: PopModule }) {
	const step = nextStep(module);
	const quiz = quizStage(module);

	return (
		<ol aria-label="Steps in this module" className="flex flex-col gap-3">
			{module.videos.map((video, index) => (
				<StepRow
					key={video.id}
					href={videoHref(video.id)}
					stage={videoStage(video, step)}
					label={String(index + 1)}
					title={video.name}
					meta={videoMeta(video)}
				/>
			))}
			{module.videos.length === 0 && (
				<li className="rounded-base border-2 border-border border-dashed p-4 text-center">
					Videos coming soon 🎬
				</li>
			)}
			{module.quiz.length > 0 && (
				<li
					aria-hidden
					className="flex items-center gap-2 pt-2 font-heading text-sm"
				>
					<FlagIcon className="size-4" />
					Finish line
				</li>
			)}
			{module.quiz.length > 0 && (
				<StepRow
					href={quizHref(module.id)}
					stage={QUIZ_STEP[quiz]}
					label="🏁"
					title={`Module quiz · ${module.quiz.length} questions`}
					meta={QUIZ_META[quiz]}
				/>
			)}
		</ol>
	);
}
