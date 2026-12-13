"use client";

import { cn } from "cn";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { PlayIcon, RotateCcwIcon } from "lucide-react";
import Link from "next/link";
import type { API_Returns } from "@/lib/api";
import {
	getQuizState,
	ReadOnlyQuiz,
} from "../../courses/_components/quiz-result";
import { videoHref } from "../../videos/_components/video-neighbors";
import { moduleHref, nextModule, type PopModule } from "./pop-state";

type QuizAnswer = API_Returns["core"]["module"]["quizAnswers"][number];
type QuizVideo = API_Returns["student"]["getQuizVideos"][number];
type ResultStage = "passed" | "retake" | "review";

const COPY: Record<ResultStage, { emoji: string; title: string }> = {
	passed: { emoji: "🎉", title: "You passed!" },
	retake: { emoji: "💪", title: "So close!" },
	review: { emoji: "⏳", title: "Answers sent!" },
};

function getStage(answers: QuizAnswer[], module: PopModule): ResultStage {
	const state = getQuizState(answers, module.quiz, true);
	if (state.passed) return "passed";
	if (state.needsRetake) return "retake";
	return "review";
}

function getMessage(stage: ResultStage, wrong: number) {
	if (stage === "passed") return "Great job! The next module is open for you.";
	if (stage === "review") {
		return "Your mentor will check your written answers soon.";
	}
	const word = wrong === 1 ? "answer" : "answers";
	return `Fix ${wrong} ${word} to pass. Your right answers are saved, so you only redo the rest.`;
}

function isCorrect(answers: QuizAnswer[], questionId: string) {
	return answers.some(
		(answer) => answer.questionId === questionId && answer.status === "correct",
	);
}

function getHelpfulVideos(
	answers: QuizAnswer[],
	module: PopModule,
	quizVideos: QuizVideo[],
) {
	const missedIds = new Set(
		module.quiz
			.filter((question) => !isCorrect(answers, question.id))
			.map((question) => question.id),
	);

	const seen = new Set<string>();
	const helpful: QuizVideo[] = [];
	for (const video of quizVideos) {
		if (!video.quizId || !missedIds.has(video.quizId)) continue;
		if (seen.has(video.id)) continue;
		seen.add(video.id);
		helpful.push(video);
	}
	return helpful;
}

function PassedActions({
	module,
	modules,
	courseId,
}: {
	module: PopModule;
	modules: PopModule[];
	courseId: string;
}) {
	const after = nextModule(modules, module);
	const coursePath = `/student/courses/${courseId}` as "/";

	return (
		<>
			{after && (
				<Button
					size="lg"
					variant="amber"
					className="h-14 w-full text-base"
					nativeButton={false}
					render={<Link href={moduleHref(after.id)} />}
				>
					{`Next: Module ${after.position} ▶`}
				</Button>
			)}
			<Button
				variant="neutral"
				className="w-full"
				nativeButton={false}
				render={<Link href={coursePath} />}
			>
				Back to my path
			</Button>
		</>
	);
}

/** Quiz screen, after submitting: score, stars, helpful videos, one clear next step. */
export function PopQuizResult({
	answers,
	quizVideos,
	module,
	modules,
	courseId,
	onRetake,
}: {
	answers: QuizAnswer[];
	quizVideos: QuizVideo[];
	module: PopModule;
	modules: PopModule[];
	courseId: string;
	onRetake: () => void;
}) {
	const stage = getStage(answers, module);
	const correct = module.quiz.filter((question) =>
		isCorrect(answers, question.id),
	).length;
	const total = module.quiz.length;
	const copy = COPY[stage];
	const helpfulVideos = getHelpfulVideos(answers, module, quizVideos);

	return (
		<Card>
			<CardHeader className="items-center text-center">
				<span aria-hidden className="text-5xl">
					{copy.emoji}
				</span>
				<CardTitle className="text-2xl">{copy.title}</CardTitle>
				<CardDescription>{getMessage(stage, total - correct)}</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col items-center gap-4">
				<p className="font-heading text-5xl">
					{correct}
					<span className="text-2xl text-foreground/50">{`/${total}`}</span>
				</p>
				<ul
					aria-label={`${correct} of ${total} correct`}
					className="flex gap-2"
				>
					{module.quiz.map((question) => (
						<li
							key={question.id}
							className={cn(
								"size-8 rounded-full border-2 border-border bg-foreground/10",
								isCorrect(answers, question.id) && "bg-secondary",
							)}
						/>
					))}
				</ul>
				{stage === "passed" && (
					<PassedActions
						module={module}
						modules={modules}
						courseId={courseId}
					/>
				)}
				{stage === "retake" && (
					<Button
						size="lg"
						variant="amber"
						className="h-14 w-full text-base"
						onClick={onRetake}
					>
						<RotateCcwIcon />
						Try again
					</Button>
				)}
				{helpfulVideos.length > 0 && (
					<div className="flex w-full flex-col gap-2">
						<p className="font-heading text-sm">These videos will help</p>
						{helpfulVideos.map((video) => (
							<Button
								key={video.id}
								variant="neutral"
								className="w-full justify-start"
								nativeButton={false}
								render={<Link href={videoHref(video.id)} />}
							>
								<PlayIcon />
								{video.name}
							</Button>
						))}
					</div>
				)}
				<details className="w-full">
					<summary className="cursor-pointer py-2 text-center font-heading underline underline-offset-4">
						See my answers
					</summary>
					<ReadOnlyQuiz answers={answers} quiz={module.quiz} />
				</details>
			</CardContent>
		</Card>
	);
}
