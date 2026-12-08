"use client";

import { cn } from "cn";
import { useParams } from "next/navigation";
import { CourseStepper } from "../../../_components/course-stepper";
import { CourseContextHeader } from "../../_components/route-header";
import { AutoPlayBar } from "../_components/autoplay-bar";
import { VideoTimeline } from "../_components/video-timeline";

export default function Layout({ children }: { children: React.ReactNode }) {
	const videoId = useParams<{ id: string }>().id;

	return (
		<>
			<CourseContextHeader target={{ videoId }} />
			<CourseStepper input={{ videoId }} />
			<div
				className={cn(
					"grid grid-cols-1 gap-4",
					"md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:grid-rows-[auto_auto_1fr]",
					"md:[&>:nth-child(1)]:row-span-2 md:[&>:nth-child(1)]:row-start-1 md:[&>:nth-child(1)]:min-h-min",
					"md:[&>:nth-child(1)]:col-start-1 md:[&>:nth-child(1)]:h-fit md:[&>:nth-child(1)]:max-h-none md:[&>:nth-child(1)]:overflow-visible",
					"md:[&>:nth-child(2)]:col-start-2 md:[&>:nth-child(2)]:row-start-1 md:[&>:nth-child(2)]:self-start",
					"md:[&>:nth-child(3)]:col-start-1 md:[&>:nth-child(3)]:row-start-3 md:[&>:nth-child(3)]:self-start",
					"md:[&>:nth-child(4)]:col-start-2 md:[&>:nth-child(4)]:row-span-2 md:[&>:nth-child(4)]:row-start-2",
				)}
			>
				{children}
				<AutoPlayBar videoId={videoId} />
				<VideoTimeline videoId={videoId} />
			</div>
		</>
	);
}
