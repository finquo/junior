"use client";

import { useParams, useSearchParams } from "next/navigation";
import { api } from "@/hooks/api";
import { LoadQuery } from "../../../../_components/load-query";
import {
	StudentErrorCard,
	StudentStateCard,
} from "../../../../_components/state-card";
import { CourseStepper } from "../../../_components/course-stepper";
import { StudentCourseVideoPlayer } from "../../courses/_components/video-player";

export default function Page() {
	const id = useParams<{ id: string }>().id;
	const courseId = useSearchParams().get("courseId");

	if (!courseId) {
		return (
			<StudentErrorCard
				title="We couldn't load this video"
				description="Open this video from its module and try again."
			/>
		);
	}

	return (
		<LoadQuery
			label="Course videos"
			api={api.student.getCourseVideoGroups.queryOptions({
				input: { courseId },
			})}
			empty={() => (
				<StudentStateCard
					title="Video not found"
					description="This video is not available in this course."
				/>
			)}
			error={() => (
				<StudentErrorCard
					title="We couldn't load this video"
					description="Please try again in a moment."
				/>
			)}
		>
			{(modules) => {
				const module = modules.find((item) =>
					item.videos.some((video) => video.id === id),
				);
				const video = module?.videos.find((item) => item.id === id);
				if (!module || !video) {
					return (
						<StudentStateCard
							title="Video not found"
							description="This video is not available in this course."
						/>
					);
				}

				return (
					<>
						<CourseStepper courseId={courseId} videoId={id} />
						<StudentCourseVideoPlayer
							video={video}
							courseId={courseId}
							modules={modules}
							module={module}
						/>
					</>
				);
			}}
		</LoadQuery>
	);
}
