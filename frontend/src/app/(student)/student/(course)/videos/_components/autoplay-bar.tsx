"use client";

import { Button } from "design/ui/button";
import { ButtonGroup } from "design/ui/button-group";
import { Field, FieldLabel } from "design/ui/field";
import { Item, ItemGroup } from "design/ui/item";
import { Switch } from "design/ui/switch";
import { RotateCcwIcon, SkipBackIcon, SkipForwardIcon } from "lucide-react";
import Link from "next/link";
import { api } from "@/hooks/api";
import { LoadQuery } from "../../../../_components/load-query";
import { StudentStatsCard } from "../../../_components/student-stats-card";
import { TodayGoalCard } from "../../../_components/today-goal-card";
import { useAutoPlay } from "../../courses/_components/autoplay";
import { ModuleQuizDialog } from "../../courses/_components/quiz-item";
import { findNeighbors, videoHref } from "./video-neighbors";

export function AutoPlayBar({ videoId }: { videoId: string }) {
	const { autoPlay, setAutoPlay } = useAutoPlay();

	return (
		<LoadQuery
			label="Course videos"
			skeleton={{ className: "h-10 w-48" }}
			api={api.student.getVideoPage.queryOptions({ input: { videoId } })}
			wrapper={(c) => (
				<Item size={"sm"} variant={"main"} className="justify-between">
					{c}
					<StudentStatsCard compact />
					<ItemGroup>
						<TodayGoalCard compact />
					</ItemGroup>
				</Item>
			)}
		>
			{(page) => {
				const { module, previousVideo, nextVideo, continueVideo } =
					findNeighbors(page.modules, videoId);
				const isLastVideo = module?.videos.at(-1)?.id === videoId;
				// The quiz comes right after the last video of its module.
				const quizNext =
					isLastVideo &&
					(module.quizState === "todo" || module.quizState === "retake");
				const quizDone =
					module?.quizState === "passed" || module?.quizState === "none";
				const nextModule = module
					? page.modules.find((item) => item.position === module.position + 1)
					: undefined;
				const nextModuleReady =
					isLastVideo && quizDone && !!nextModule && !nextModule.locked;

				return (
					<>
						<Field className="w-fit" orientation="horizontal">
							<FieldLabel htmlFor="course-autoplay">Auto play</FieldLabel>
							<Switch
								id="course-autoplay"
								checked={autoPlay}
								onCheckedChange={setAutoPlay}
							/>
						</Field>
						{continueVideo && (
							<Button
								size="sm"
								variant="neutral"
								link
								render={<Link href={videoHref(continueVideo.id)} />}
							>
								<RotateCcwIcon />
								Continue learning
							</Button>
						)}
						<ButtonGroup>
							{previousVideo && (
								<Button
									size="sm"
									variant="neutral"
									link
									render={<Link href={videoHref(previousVideo.id)} />}
								>
									<SkipBackIcon />
									Previous video
								</Button>
							)}
							{quizNext && (
								<ModuleQuizDialog
									courseId={page.courseId}
									moduleId={module.id}
									moduleUnlocked={!module.locked}
									quiz={module.quiz}
									videosAttended={module.videosCompleted}
								>
									<Button size="sm" variant="neutral">
										Next quiz
										<SkipForwardIcon />
									</Button>
								</ModuleQuizDialog>
							)}
							{!quizNext && !nextModuleReady && nextVideo && (
								<Button
									size="sm"
									variant="neutral"
									link
									render={<Link href={videoHref(nextVideo.id)} />}
								>
									Next video
									<SkipForwardIcon />
								</Button>
							)}
							{!quizNext && nextModuleReady && (
								<Button
									size="sm"
									variant="neutral"
									link
									render={
										<Link href={`/student/modules/${nextModule.id}` as "/"} />
									}
								>
									Next module
									<SkipForwardIcon />
								</Button>
							)}
						</ButtonGroup>
					</>
				);
			}}
		</LoadQuery>
	);
}
