"use client";

import { Badge } from "design/ui/badge";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "design/ui/card";
import { useParams, useSearchParams } from "next/navigation";
import { api } from "@/hooks/api";
import { LoadQuery } from "../../../../_components/load-query";
import {
	StudentErrorCard,
	StudentStateCard,
} from "../../../../_components/state-card";
import { ModuleLockBadge } from "../../courses/_components/module-lock";
import { ModuleProgress } from "../../courses/_components/module-progress";
import { ModuleQuizItem } from "../../courses/_components/quiz-item";
import {
	ModuleLockedItem,
	VideoItem,
} from "../../courses/_components/video-item";

export default function Page() {
	const id = useParams<{ id: string }>().id;
	const courseId = useSearchParams().get("courseId");

	if (!courseId) {
		return (
			<StudentErrorCard
				title="We couldn't load this module"
				description="Open this module from its course timeline and try again."
			/>
		);
	}

	return (
		<LoadQuery
			label="Module"
			api={api.student.getCourseVideoGroups.queryOptions({
				input: { courseId },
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
			{(modules) => {
				const module = modules.find((item) => item.id === id);
				if (!module) {
					return (
						<StudentStateCard
							title="Module not found"
							description="This module is not available in this course."
						/>
					);
				}

				const videosAttended =
					module.videos.length > 0 &&
					module.videos.every((video) => video.status === "watched");

				return (
					<div className="flex flex-col gap-4">
						<Card>
							<CardHeader>
								<CardTitle>{`Module ${module.position}: ${module.name}`}</CardTitle>
								{module.description && (
									<CardDescription>{module.description}</CardDescription>
								)}
							</CardHeader>
							<CardContent className="space-y-4">
								<ModuleProgress module={module} />
								{module.quiz.length > 0 && (
									<ModuleQuizItem
										courseId={courseId}
										moduleId={module.id}
										quiz={module.quiz}
										moduleUnlocked={!module.locked}
										videosAttended={videosAttended}
									/>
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
								{module.locked && (
									<ModuleLockedItem unlockAt={module.unlockAt} />
								)}
								{module.videos.map((video) => (
									<VideoItem key={video.id} video={video} courseId={courseId} />
								))}
								{module.videos.length === 0 && (
									<Badge variant="neutral">Videos coming soon</Badge>
								)}
								{module.quiz.length > 0 && (
									<div className="ps-2">
										<ModuleQuizItem
											courseId={courseId}
											moduleId={module.id}
											quiz={module.quiz}
											moduleUnlocked={!module.locked}
											videosAttended={videosAttended}
										/>
									</div>
								)}
							</CardContent>
						</Card>
					</div>
				);
			}}
		</LoadQuery>
	);
}
