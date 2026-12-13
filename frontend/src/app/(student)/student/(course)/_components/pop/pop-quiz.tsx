"use client";

import { useMutation } from "@tanstack/react-query";
import { Alert, AlertDescription, AlertTitle } from "design/ui/alert";
import { Button } from "design/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { Progress } from "design/ui/progress";
import {
	Questionnaire,
	QuestionnaireChoice,
	QuestionnaireChoices,
	QuestionnaireError,
	QuestionnaireInput,
	QuestionnaireItem,
	QuestionnaireTitle,
} from "design/ui/questionnaire";
import { toast } from "design/ui/toast";
import {
	ArrowRightIcon,
	CheckCircle2Icon,
	ClockIcon,
	LockIcon,
	PlayIcon,
	XCircleIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { api, refetchAPIs } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { getQuizState } from "../../courses/_components/quiz-result";
import { videoHref } from "../../videos/_components/video-neighbors";
import { refreshProgress } from "../refresh-progress";
import { PopQuizResult } from "./pop-quiz-result";
import { moduleHref, type PopModule } from "./pop-state";

type QuizAnswer = API_Returns["core"]["module"]["quizAnswers"][number];
type QuizVideo = API_Returns["student"]["getQuizVideos"][number];
type AnswerStatus = API_Returns["core"]["module"]["quizAnswer"]["status"];
type QuizQuestion = PopModule["quiz"][number];
type Mode = "intro" | "answer" | "result";

function getMode(
	answers: QuizAnswer[],
	module: PopModule,
	started: boolean,
	retaking: boolean,
): Mode {
	if (retaking) return "answer";
	const { hasAnswers, hasMissing } = getQuizState(answers, module.quiz, true);
	if (hasAnswers && !hasMissing) return "result";
	if (started) return "answer";
	return "intro";
}

function getPendingQuestions(answers: QuizAnswer[], questions: QuizQuestion[]) {
	const remaining = questions.filter(
		(question) =>
			!answers.some(
				(answer) =>
					answer.questionId === question.id && answer.status === "correct",
			),
	);
	return remaining.length > 0 ? remaining : questions;
}

const RULES = [
	"One question at a time. Take your time!",
	"Get every answer right to pass.",
	"Wrong answer? Your right answers are saved, so you only redo the rest.",
];

function QuizIntro({
	module,
	onStart,
}: {
	module: PopModule;
	onStart: () => void;
}) {
	return (
		<Card>
			<CardHeader className="items-center text-center">
				<span aria-hidden className="text-5xl">
					🏁
				</span>
				<CardTitle className="text-2xl">{`Module ${module.position} quiz`}</CardTitle>
				<CardDescription>{`${module.quiz.length} questions about "${module.name}"`}</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-4">
				<ul className="flex flex-col gap-2">
					{RULES.map((rule) => (
						<li
							key={rule}
							className="rounded-base border-2 border-border bg-background px-3 py-2"
						>
							{rule}
						</li>
					))}
				</ul>
				<Button
					size="lg"
					variant="amber"
					className="h-14 w-full text-base"
					onClick={onStart}
				>
					<PlayIcon />
					Start the quiz
				</Button>
			</CardContent>
		</Card>
	);
}

/** Shown when the quiz route is opened before the videos are done. */
export function PopQuizLocked({ module }: { module: PopModule }) {
	return (
		<Card>
			<CardHeader className="items-center text-center">
				<span className="flex size-14 items-center justify-center rounded-full border-2 border-border bg-foreground/10">
					<LockIcon className="size-6" />
				</span>
				<CardTitle>The quiz opens soon</CardTitle>
				<CardDescription>
					Watch all the videos in this module first. Then come back here!
				</CardDescription>
			</CardHeader>
			<CardContent>
				<Button
					className="w-full"
					nativeButton={false}
					render={<Link href={moduleHref(module.id)} />}
				>
					Go to the videos
				</Button>
			</CardContent>
		</Card>
	);
}

function InstantFeedback({
	status,
	linkedVideo,
}: {
	status: AnswerStatus;
	linkedVideo?: QuizVideo;
}) {
	if (status === "correct") {
		return (
			<Alert className="bg-success text-success-foreground">
				<CheckCircle2Icon />
				<AlertTitle>Right answer!</AlertTitle>
				<AlertDescription>Nice work — keep going.</AlertDescription>
			</Alert>
		);
	}

	if (status === "answered") {
		return (
			<Alert className="bg-info text-info-foreground">
				<ClockIcon />
				<AlertTitle>Sent to your mentor to check</AlertTitle>
				<AlertDescription>
					Written answers are reviewed by your mentor.
				</AlertDescription>
			</Alert>
		);
	}

	return (
		<div className="flex flex-col gap-3">
			<Alert variant="destructive">
				<XCircleIcon />
				<AlertTitle>Not quite right</AlertTitle>
				<AlertDescription>
					You can try this question again on your next round.
				</AlertDescription>
			</Alert>
			{linkedVideo && (
				<Button
					variant="neutral"
					className="w-full justify-start"
					nativeButton={false}
					render={<Link href={videoHref(linkedVideo.id)} />}
				>
					<PlayIcon />
					{`This video explains it: ${linkedVideo.name}`}
				</Button>
			)}
		</div>
	);
}

function SingleQuestionRunner({
	moduleId,
	questions,
	quizVideos,
	onFinished,
}: {
	moduleId: string;
	questions: QuizQuestion[];
	quizVideos: QuizVideo[];
	onFinished: () => void;
}) {
	const [index, setIndex] = useState(0);
	const [feedback, setFeedback] = useState<AnswerStatus | null>(null);

	const submit = useMutation(
		api.core.module.quizAnswer.mutationOptions({
			onSuccess: (result) => {
				setFeedback(result.status);
				void refetchAPIs([
					api.core.module.quizAnswers.queryKey({ input: { moduleId } }),
				]);
				refreshProgress();
			},
			onError: (error) =>
				toast.add({
					title: "Could not check answer",
					description: error.message,
					type: "error",
				}),
		}),
	);

	const question = questions[index];
	if (!question) return null;

	const choices =
		question.type === "choices"
			? question.choices
			: question.type === "options"
				? question.options
				: [];
	const isText = question.type === "text";
	const linkedVideo = quizVideos.find((video) => video.quizId === question.id);
	const isLast = index + 1 >= questions.length;
	const progressValue = ((index + (feedback ? 1 : 0)) / questions.length) * 100;
	const nextLabel = isLast ? "See result" : "Next question";

	const handleAnswerSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (feedback) return;

		const formData = new FormData(event.currentTarget);
		const anwser =
			question.type === "choices"
				? formData.getAll(question.id).map(String)
				: String(formData.get(question.id) ?? "");

		void submit
			.mutateAsync({ moduleId, questionId: question.id, anwser })
			.catch(() => undefined);
	};

	const handleNext = () => {
		if (isLast) {
			onFinished();
			return;
		}
		setFeedback(null);
		setIndex((prev) => prev + 1);
	};

	return (
		<div className="flex flex-col gap-4">
			<div className="flex items-center justify-between gap-3 font-heading text-sm">
				<span>{`Question ${index + 1} of ${questions.length}`}</span>
			</div>
			<Progress value={progressValue} />
			<Questionnaire
				key={question.id}
				items={[{ name: question.id }]}
				onSubmit={handleAnswerSubmit}
			>
				<QuestionnaireItem
					name={question.id}
					multiple={question.type === "choices"}
				>
					<QuestionnaireTitle>{question.question}</QuestionnaireTitle>
					<QuestionnaireChoices>
						{choices.map((choice) => (
							<QuestionnaireChoice key={choice} value={choice}>
								{choice}
							</QuestionnaireChoice>
						))}
						{isText && (
							<QuestionnaireInput
								placeholder="Type your answer"
								aria-label={question.question}
							/>
						)}
					</QuestionnaireChoices>
					<QuestionnaireError />
				</QuestionnaireItem>
				{!feedback && (
					<Button
						type="submit"
						size="lg"
						variant="amber"
						className="mt-4 h-14 w-full text-base"
						disabled={submit.isPending}
					>
						Check answer
					</Button>
				)}
			</Questionnaire>
			{feedback && (
				<>
					<InstantFeedback status={feedback} linkedVideo={linkedVideo} />
					<Button
						size="lg"
						variant="amber"
						className="h-14 w-full text-base"
						onClick={handleNext}
					>
						{nextLabel}
						<ArrowRightIcon />
					</Button>
				</>
			)}
		</div>
	);
}

/** Full-page module quiz: intro, one question at a time with instant feedback, then result. */
export function PopQuiz({
	answers,
	quizVideos,
	module,
	modules,
	courseId,
}: {
	answers: QuizAnswer[];
	quizVideos: QuizVideo[];
	module: PopModule;
	modules: PopModule[];
	courseId: string;
}) {
	const [started, setStarted] = useState(false);
	const [retaking, setRetaking] = useState(false);
	const [runQuestions, setRunQuestions] = useState<QuizQuestion[]>([]);

	const mode = getMode(answers, module, started, retaking);

	const startRun = (isRetake: boolean) => {
		setRunQuestions(getPendingQuestions(answers, module.quiz));
		setStarted(true);
		setRetaking(isRetake);
	};

	if (mode === "intro") {
		return <QuizIntro module={module} onStart={() => startRun(false)} />;
	}

	if (mode === "result") {
		return (
			<PopQuizResult
				answers={answers}
				quizVideos={quizVideos}
				module={module}
				modules={modules}
				courseId={courseId}
				onRetake={() => startRun(true)}
			/>
		);
	}

	const questions =
		runQuestions.length > 0
			? runQuestions
			: getPendingQuestions(answers, module.quiz);

	return (
		<Card>
			<CardContent className="pt-6">
				<SingleQuestionRunner
					moduleId={module.id}
					questions={questions}
					quizVideos={quizVideos}
					onFinished={() => {
						setRetaking(false);
						setStarted(false);
						setRunQuestions([]);
					}}
				/>
			</CardContent>
		</Card>
	);
}
