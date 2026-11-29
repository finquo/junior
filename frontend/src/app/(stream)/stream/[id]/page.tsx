"use client";

import { useParams } from "next/navigation";
import { StaffCourseVideoPlayer } from "../_components/video-player";

export default function Page() {
	const videoId = useParams<{ id: string }>().id;

	return <StaffCourseVideoPlayer videoId={videoId} />;
}
