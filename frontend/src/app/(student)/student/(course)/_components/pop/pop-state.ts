import type { API_Returns } from "@/lib/api";
import { videoHref } from "../../videos/_components/video-neighbors";

/**
 * Pop theme helpers for the recorded course.
 * Every screen asks the same questions ("what is done, what is next, what is
 * locked"), so the answers live here and the components only render them.
 */

export type PopModule = API_Returns["student"]["getCourseVideoGroups"][number];
export type PopVideo = PopModule["videos"][number];

/** The five Finquo Junior logo colours, in the order modules use them. */
const POP_TONES = [
	{ bg: "bg-chart-1", text: "text-main-foreground" },
	{ bg: "bg-chart-2", text: "text-secondary-foreground" },
	{ bg: "bg-chart-3", text: "text-main-foreground" },
	{ bg: "bg-chart-4", text: "text-secondary-foreground" },
	{ bg: "bg-chart-5", text: "text-secondary-foreground" },
] as const;

export function popTone(position: number) {
	const index = (Math.max(1, position) - 1) % POP_TONES.length;
	return POP_TONES[index];
}

export function moduleHref(id: string) {
	return `/student/modules/${id}` as "/";
}

export function quizHref(moduleId: string) {
	return `/student/modules/${moduleId}/quiz` as "/";
}

export function isModuleDone(module: PopModule) {
	return module.status === "attended";
}

export function countDone(modules: PopModule[]) {
	return modules.filter(isModuleDone).length;
}

/** The module "Continue" goes to: the first one that is open and not done. */
export function currentModule(modules: PopModule[]) {
	return modules.find((module) => !module.locked && !isModuleDone(module));
}

export function nextModule(modules: PopModule[], module: PopModule) {
	return modules.find((item) => item.position === module.position + 1);
}

export type ModuleStage = "done" | "current" | "open" | "locked";

export function moduleStage(
	module: PopModule,
	current: PopModule | undefined,
): ModuleStage {
	if (isModuleDone(module)) return "done";
	if (module.locked) return "locked";
	if (current?.id === module.id) return "current";
	return "open";
}

export type NextStep =
	| { kind: "video"; video: PopVideo }
	| { kind: "quiz" }
	| { kind: "done" }
	| { kind: "locked" };

/** The one thing the student should do next inside a module. */
export function nextStep(module: PopModule): NextStep {
	if (module.locked) return { kind: "locked" };

	const video = module.videos.find(
		(item) => item.status !== "watched" && item.canWatch,
	);
	if (video) return { kind: "video", video };

	const quizOpen = module.quiz.length > 0 && module.quizState !== "passed";
	if (quizOpen) return { kind: "quiz" };

	return { kind: "done" };
}

export function nextStepHref(module: PopModule) {
	const step = nextStep(module);
	if (step.kind === "video") return videoHref(step.video.id);
	if (step.kind === "quiz") return quizHref(module.id);
	return moduleHref(module.id);
}

export type StepStage = "done" | "next" | "open" | "locked";

export function videoStage(video: PopVideo, step: NextStep): StepStage {
	if (video.status === "watched") return "done";
	if (!video.canWatch) return "locked";
	if (step.kind === "video" && step.video.id === video.id) return "next";
	return "open";
}

export type QuizStage = "locked" | "ready" | "retake" | "review" | "passed";

export function quizStage(module: PopModule): QuizStage {
	if (module.quizState === "passed") return "passed";
	if (module.locked || !module.videosCompleted) return "locked";
	if (module.quizState === "retake") return "retake";
	if (module.quizState === "review") return "review";
	return "ready";
}
