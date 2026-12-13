"use client";

import { cn } from "cn";
import { Badge } from "design/ui/badge";
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { CheckIcon, ListChecksIcon, LockIcon, TrophyIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CourseQuizDialog } from "../../courses/_components/course-quiz-item";
import {
	countDone,
	currentModule,
	type ModuleStage,
	moduleHref,
	moduleStage,
	type PopModule,
	popTone,
} from "./pop-state";

const WAVE_OFFSETS = [0, 40, 80, 40] as const;

type PathSegment = {
	d: string;
	strokeClass: string;
	dashArray?: string;
};

function StopIcon({
	stage,
	position,
}: {
	stage: ModuleStage;
	position: number;
}) {
	if (stage === "done") return <CheckIcon className="size-7" strokeWidth={3} />;
	if (stage === "locked") return <LockIcon className="size-6" />;
	return <span className="font-heading text-2xl">{position}</span>;
}

function circleClass(stage: ModuleStage, position: number) {
	const tone = popTone(position);
	if (stage === "done") return "bg-success text-secondary-foreground";
	if (stage === "locked")
		return "bg-background text-foreground/50 shadow-none opacity-80";
	if (stage === "current") {
		return cn(tone.bg, tone.text, "size-[76px] ring-4 ring-secondary");
	}
	return cn(tone.bg, tone.text);
}

function stopSubtitle(module: PopModule, stage: ModuleStage) {
	if (stage === "done") return "Completed";
	if (stage === "current") {
		const watched = module.videos.filter(
			(video) => video.status === "watched",
		).length;
		return `${watched} of ${module.videos.length} videos watched`;
	}
	const quizPart = module.quiz.length > 0 ? " + quiz" : "";
	return `${module.videos.length} videos${quizPart}`;
}

function JourneyStop({
	module,
	stage,
	offset,
}: {
	module: PopModule;
	stage: ModuleStage;
	offset: number;
}) {
	const subtitle = stopSubtitle(module, stage);

	return (
		<Link
			href={moduleHref(module.id)}
			aria-label={`Module ${module.position}: ${module.name}`}
			style={{ paddingLeft: offset }}
			className="relative z-10 flex w-full items-center gap-3.5 py-2.5 text-left"
		>
			<span
				data-pop-node
				className={cn(
					"relative flex size-16 shrink-0 items-center justify-center rounded-full border-2 border-border shadow-shadow transition-transform",
					circleClass(stage, module.position),
				)}
			>
				<StopIcon stage={stage} position={module.position} />
				{stage === "done" && (
					<span
						aria-hidden
						className="absolute -right-1 -bottom-1 flex size-6 items-center justify-center rounded-full border-2 border-border bg-secondary-background text-foreground"
					>
						<CheckIcon className="size-3.5" strokeWidth={3} />
					</span>
				)}
			</span>
			{stage === "current" && (
				<Badge
					size="sm"
					variant="amber"
					style={{ left: offset + 52 }}
					className="absolute -top-1 z-20"
				>
					You are here
				</Badge>
			)}
			<span className="flex min-w-0 flex-1 flex-col">
				<span className="font-heading text-foreground/60 text-xs">
					{`Module ${module.position}`}
				</span>
				<span
					className={cn(
						"line-clamp-2 font-heading text-lg leading-tight",
						stage === "locked" && "text-foreground/50",
					)}
				>
					{module.name}
				</span>
				<span className="text-foreground/60 text-xs">{subtitle}</span>
			</span>
		</Link>
	);
}

function computeSegments(
	wrap: HTMLElement,
	modules: PopModule[],
	completed: boolean,
) {
	const box = wrap.getBoundingClientRect();
	const nodes = [...wrap.querySelectorAll<HTMLElement>("[data-pop-node]")];
	const pts = nodes.map((node) => {
		const rect = node.getBoundingClientRect();
		return [
			rect.left - box.left + rect.width / 2,
			rect.top - box.top + rect.height / 2,
		] as const;
	});

	const segments: PathSegment[] = [];
	for (let i = 1; i < pts.length; i++) {
		const a = pts[i - 1];
		const b = pts[i];
		const my = (a[1] + b[1]) / 2;
		const solid =
			i - 1 < modules.length
				? modules[i - 1]?.status === "attended"
				: completed;
		segments.push({
			d: `M${a[0]} ${a[1]} C ${a[0]} ${my}, ${b[0]} ${my}, ${b[0]} ${b[1]}`,
			strokeClass: solid ? "stroke-border" : "stroke-foreground/25",
			dashArray: solid ? undefined : "6 7",
		});
	}

	return {
		width: box.width,
		height: box.height,
		segments,
	};
}

function CourseQuizStop({
	courseId,
	quiz,
	allModulesDone,
	completed,
	offset,
}: {
	courseId: string;
	quiz: PopModule["quiz"];
	allModulesDone: boolean;
	completed: boolean;
	offset: number;
}) {
	const stage: ModuleStage = completed
		? "done"
		: allModulesDone
			? "current"
			: "locked";
	const nodeClass = completed
		? "bg-success text-secondary-foreground"
		: allModulesDone
			? "size-[76px] bg-secondary text-secondary-foreground ring-4 ring-secondary"
			: "bg-background text-foreground/50 shadow-none opacity-80";
	const subtitle = completed
		? "Completed"
		: allModulesDone
			? `${quiz.length} questions · Ready`
			: "Finish all modules to unlock";

	return (
		<CourseQuizDialog
			courseId={courseId}
			canAttempt={allModulesDone}
			quiz={quiz}
		>
			<button
				type="button"
				aria-label="Final quiz"
				style={{ paddingLeft: offset }}
				className="relative z-10 flex w-full cursor-pointer items-center gap-3.5 py-2.5 text-left"
			>
				<span
					data-pop-node
					className={cn(
						"relative flex size-16 shrink-0 items-center justify-center rounded-full border-2 border-border shadow-shadow transition-transform",
						nodeClass,
					)}
				>
					{stage === "done" && <CheckIcon className="size-7" strokeWidth={3} />}
					{stage === "current" && <ListChecksIcon className="size-7" />}
					{stage === "locked" && <LockIcon className="size-6" />}
					{stage === "done" && (
						<span
							aria-hidden
							className="absolute -right-1 -bottom-1 flex size-6 items-center justify-center rounded-full border-2 border-border bg-secondary-background text-foreground"
						>
							<CheckIcon className="size-3.5" strokeWidth={3} />
						</span>
					)}
				</span>
				{stage === "current" && (
					<Badge
						size="sm"
						variant="amber"
						style={{ left: offset + 52 }}
						className="absolute -top-1 z-20"
					>
						You are here
					</Badge>
				)}
				<span className="flex min-w-0 flex-1 flex-col">
					<span className="font-heading text-foreground/60 text-xs">
						Final step
					</span>
					<span
						className={cn(
							"line-clamp-2 font-heading text-lg leading-tight",
							stage === "locked" && "text-foreground/50",
						)}
					>
						Course quiz
					</span>
					<span className="text-foreground/60 text-xs">{subtitle}</span>
				</span>
			</button>
		</CourseQuizDialog>
	);
}

/** Course home: wave timeline of modules ending at the certificate. */
export function PopJourney({
	modules,
	completed,
	courseId,
	quiz = [],
	action,
}: {
	modules: PopModule[];
	completed: boolean;
	courseId?: string;
	quiz?: PopModule["quiz"];
	action?: React.ReactNode;
}) {
	const current = currentModule(modules);
	const modulesLeft = modules.length - countDone(modules);
	const [pathState, setPathState] = useState<{
		width: number;
		height: number;
		segments: PathSegment[];
	}>({ width: 0, height: 0, segments: [] });

	const certSubtitle = completed
		? "Ready to download!"
		: `${modulesLeft} ${modulesLeft === 1 ? "module" : "modules"} to go`;
	const certCircleClass = completed
		? "bg-secondary text-secondary-foreground"
		: "bg-background text-foreground/50 shadow-none";

	return (
		<Card>
			<CardHeader>
				<CardTitle className="text-xl">Your journey</CardTitle>
				<CardDescription>
					Finish a module&apos;s quiz to open the next one.
				</CardDescription>
				{action && <CardAction>{action}</CardAction>}
			</CardHeader>
			<CardContent>
				<nav
					ref={(el) => {
						if (!el) return;
						const update = () =>
							setPathState(computeSegments(el, modules, completed));
						update();
						const observer = new ResizeObserver(update);
						observer.observe(el);
						return () => observer.disconnect();
					}}
					aria-label="Your learning path"
					className="relative flex flex-col"
				>
					{pathState.width > 0 && pathState.height > 0 && (
						<svg
							aria-hidden="true"
							viewBox={`0 0 ${pathState.width} ${pathState.height}`}
							className="pointer-events-none absolute top-0 left-0 z-0 size-full overflow-visible"
						>
							{pathState.segments.map((seg, i) => (
								<path
									key={i as number}
									d={seg.d}
									fill="none"
									className={seg.strokeClass}
									strokeWidth={3}
									strokeDasharray={seg.dashArray}
									strokeLinecap="round"
								/>
							))}
						</svg>
					)}
					{modules.map((module, index) => (
						<JourneyStop
							key={module.id}
							module={module}
							stage={moduleStage(module, current)}
							offset={WAVE_OFFSETS[index % WAVE_OFFSETS.length]}
						/>
					))}
					{courseId && quiz.length > 0 && (
						<CourseQuizStop
							courseId={courseId}
							quiz={quiz}
							allModulesDone={modulesLeft === 0}
							completed={completed}
							offset={WAVE_OFFSETS[modules.length % WAVE_OFFSETS.length]}
						/>
					)}
					<a
						href="#certificate"
						className="relative z-10 flex w-full items-center gap-3.5 py-2.5 text-left"
					>
						<span
							data-pop-node
							className={cn(
								"flex size-16 shrink-0 items-center justify-center rounded-full border-2 border-border shadow-shadow",
								certCircleClass,
							)}
						>
							<TrophyIcon className="size-7" />
						</span>
						<span className="flex min-w-0 flex-1 flex-col">
							<span className="font-heading text-foreground/60 text-xs">
								Finish line
							</span>
							<span
								className={cn(
									"font-heading text-lg leading-tight",
									!completed && "text-foreground/50",
								)}
							>
								Your certificate
							</span>
							<span className="text-foreground/60 text-xs">{certSubtitle}</span>
						</span>
					</a>
				</nav>
			</CardContent>
		</Card>
	);
}
