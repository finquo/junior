import {
	getCourseVideoMetadata,
	promoteCourseVideoFrameCapture,
} from "@/stream/bucket";
import {
	COURSE_VIDEO_THUMBNAIL_AT_META,
	CourseVideoThumbnailAtZod,
} from "@/stream/config";
import {
	createCourseVideoConvertJob,
	createCourseVideoFrameCaptureJob,
} from "@/stream/convert";
import { syncCourseVideoDuration } from "@/stream/duration";
import {
	COURSE_VIDEO_FRAME_CAPTURE_KEY,
	COURSE_VIDEO_SOURCE_KEY,
	courseVideoSourceKey,
} from "@/stream/paths";

export type S3Event = {
	Records: {
		s3: {
			bucket: { name: string };
			object: { key: string };
		};
	}[];
};

export const handleMediaEvent = async (event: S3Event) => {
	for (const record of event.Records) {
		const key = decodeURIComponent(record.s3.object.key.replace(/\+/g, " "));

		const frame = COURSE_VIDEO_FRAME_CAPTURE_KEY.exec(key);
		if (frame?.[1]) {
			await promoteCourseVideoFrameCapture(frame[1]);
			continue;
		}

		const match = COURSE_VIDEO_SOURCE_KEY.exec(key);
		if (!match?.[1]) continue;

		const videoId = match[1];
		const sourceKey = courseVideoSourceKey(videoId);

		await syncCourseVideoDuration(videoId);

		await createCourseVideoConvertJob({ videoId, sourceKey });

		const metadata = await getCourseVideoMetadata(sourceKey);
		const thumbnailAt = CourseVideoThumbnailAtZod.safeParse(
			Number(metadata[COURSE_VIDEO_THUMBNAIL_AT_META]),
		);
		if (!thumbnailAt.success) continue;

		await createCourseVideoFrameCaptureJob({
			videoId,
			sourceKey,
			seconds: thumbnailAt.data,
		});
	}
};
