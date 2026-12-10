"use client";

import { useQuery } from "@tanstack/react-query";
import { pointActions } from "backend/config";
import {
	Attachment,
	AttachmentContent,
	AttachmentDescription,
	AttachmentMedia,
	AttachmentTitle,
} from "design/ui/attachment";
import { Badge } from "design/ui/badge";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { BookOpenCheckIcon, CirclePlayIcon } from "lucide-react";
import { useParams } from "next/navigation";
import { api } from "@/hooks/api";
import type { API_Returns } from "@/lib/api";
import { LoadQuery } from "../../../../_components/load-query";
import {
	StudentErrorCard,
	StudentStateCard,
} from "../../../../_components/state-card";
import { ModuleLockedItem } from "../../courses/_components/module-lock";
import { ModuleProgress } from "../../courses/_components/module-progress";
import { ModuleQuizItem } from "../../courses/_components/quiz-item";
import { VideoItem } from "../../courses/_components/video-item";

type ModulePage = NonNullable<API_Returns["student"]["getModulePage"]>;
type Module = ModulePage["modules"][number];

function ModulePoints({ module }: { module: Module }) {
	const { data: answers = [] } = useQuery(
		api.core.module.quizAnswers.queryOptions({
			input: { moduleId: module.id },
		}),
	);

	const watchedVideos = module.videos.filter(
		(video) => video.status === "watched",
	).length;
	const videoPoints = watchedVideos * pointActions.videoWatched.points;
	const videoTotal = module.videos.length * pointActions.videoWatched.points;

	const correctQuiz = module.quiz.filter((question) =>
		answers.some(
			(answer) =>
				answer.questionId === question.id && answer.status === "correct",
		),
	).length;
	const quizPoints = correctQuiz * pointActions.quizCorrect.points;
	const quizTotal = module.quiz.length * pointActions.quizCorrect.points;

	return (
		<>
			{module.videos.length > 0 && (
				<Attachment variant={videoTotal === videoPoints ? "main" : "main-muted"}>
					<AttachmentMedia variant="icon">
						<CirclePlayIcon />
					</AttachmentMedia>
					<AttachmentContent>
						<AttachmentTitle>Videos</AttachmentTitle>
						<AttachmentDescription>
							{videoPoints}/{videoTotal} points
						</AttachmentDescription>
					</AttachmentContent>
				</Attachment>
			)}
			{module.quiz.length > 0 && (
				<Attachment variant={quizPoints === quizTotal ? "main" : "main-muted"}>
					<AttachmentMedia variant="icon">
						<BookOpenCheckIcon />
					</AttachmentMedia>
					<AttachmentContent>
						<AttachmentTitle>Quiz</AttachmentTitle>
						<AttachmentDescription>
							{quizPoints}/{quizTotal} points
						</AttachmentDescription>
					</AttachmentContent>
				</Attachment>
			)}
		</>
	);
}

export default function Page() {
	const id = useParams<{ id: string }>().id;

	return (
		<LoadQuery
			label="Module"
			api={api.student.getModulePage.queryOptions({
				input: { moduleId: id },
			})}
			empty={() => (
				<StudentStateCard
					title="Module not found"
					description="This module is not available in this course."
				/>
			)}
			error={() => (
				<StudentErrorCard
					title="We couldn't load this module"
					description="Please try again in a moment."
				/>
			)}
		>
			{(page) => {
				const module = page.modules.find((item) => item.id === id);
				if (!module) {
					return (
						<StudentStateCard
							title="Module not found"
							description="This module is not available in this course."
						/>
					);
				}

				const videosAttended = module.videosCompleted;

				return (
					<div className="flex flex-col gap-4">
						<Card>
							<CardHeader>
								<CardTitle>{`Module ${module.position}: ${module.name}`}</CardTitle>
								{module.description && (
									<CardDescription>{module.description}</CardDescription>
								)}
							</CardHeader>
							<CardContent>
								<ModuleProgress module={module} />
							</CardContent>
							<CardContent className="grid grid-cols-1 gap-4 md:grid-cols-3 [&>*]:w-full">
								{module.quiz.length > 0 && (
									<ModuleQuizItem
										courseId={page.courseId}
										moduleId={module.id}
										quiz={module.quiz}
										moduleUnlocked={!module.locked}
										videosAttended={videosAttended}
									/>
								)}
								{(module.videos.length > 0 || module.quiz.length > 0) && (
									<ModulePoints module={module} />
								)}
							</CardContent>
						</Card>
						<Card>
							<CardHeader>
								<CardTitle>Videos</CardTitle>
								<CardDescription>
									{`${module.videos.length} videos in this module`}
								</CardDescription>
							</CardHeader>
							<CardContent className="flex flex-col gap-3">
								{module.locked && <ModuleLockedItem module={module} />}
								{module.videos.map((video) => (
									<VideoItem key={video.id} video={video} />
								))}
								{module.videos.length === 0 && (
									<Badge variant="neutral">Videos coming soon</Badge>
								)}
								{module.quiz.length > 0 && (
									<ModuleQuizItem
										thumbnail
										courseId={page.courseId}
										moduleId={module.id}
										quiz={module.quiz}
										moduleUnlocked={!module.locked}
										videosAttended={videosAttended}
									/>
								)}
							</CardContent>
						</Card>
					</div>
				);
			}}
		</LoadQuery>
	);
}
