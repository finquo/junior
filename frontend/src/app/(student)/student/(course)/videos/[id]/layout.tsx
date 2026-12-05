"use client";

import { useParams } from "next/navigation";
import { CourseStepper } from "../../../_components/course-stepper";
import { AutoPlayBar } from "../_components/autoplay-bar";
import { VideoTimeline } from "../_components/video-timeline";

export default function Layout({ children }: { children: React.ReactNode }) {
	const videoId = useParams<{ id: string }>().id;

	return (
		<div>
			<CourseStepper input={{ videoId }} />
			{children}
			<AutoPlayBar videoId={videoId} />
			<VideoTimeline videoId={videoId} />
		</div>
	);
}
