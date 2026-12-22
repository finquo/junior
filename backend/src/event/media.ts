import { NotificationTemplate } from "@/chat/template/notification";
import { runMediaPipelineForSlot } from "@/media/pipeline";
import { db } from "@/services";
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

const SLOT_VIDEO_KEY = /^media\/([^/]+)\/videos\/(\d+)\.mp4$/;

async function notifyScheduler(
	phoneNumber: string | null | undefined,
	title: string,
	message: string,
) {
	const number = phoneNumber?.replace(/\D/g, "");
	if (!number) return;

	try {
		await NotificationTemplate(number, title, message);
	} catch (error) {
		console.error("[event-slot-video-notify]", number, error);
	}
}

async function handleSlotVideoCreated(id: string, index: number) {
	const slot = await db.query.slot.findFirst({
		where: { id },
		with: {
			lesson: { columns: { name: true } },
			student: { with: { user: { columns: { name: true } } } },
			scheduler: { with: { user: { columns: { phoneNumber: true } } } },
		},
	});

	const label = `${slot?.lesson?.name ?? `Slot ${id}`}${
		slot?.student?.user?.name ? ` (${slot.student.user.name})` : ""
	} [video ${index}]`;
	const schedulerPhone = slot?.scheduler?.user?.phoneNumber;

	let step = "initialization";
	try {
		await runMediaPipelineForSlot({
			id,
			index,
			reset: true,
			onStep: (nextStep) => {
				step = nextStep;
			},
		});

		await notifyScheduler(
			schedulerPhone,
			"Report ready",
			`Report generated for ${label}.`,
		);
	} catch (error) {
		console.error("[event-slot-video-pipeline]", { id, index, step, error });
		await notifyScheduler(
			schedulerPhone,
			"Report failed",
			`Pipeline failed at "${step}" for ${label}.`,
		);
	}
}

export const handleMediaEvent = async (event: S3Event) => {
	for (const record of event.Records) {
		const key = decodeURIComponent(record.s3.object.key.replace(/\+/g, " "));

		const slotVideo = SLOT_VIDEO_KEY.exec(key);
		if (slotVideo?.[1] && slotVideo[2]) {
			await handleSlotVideoCreated(slotVideo[1], Number(slotVideo[2]));
			continue;
		}

		const frame = COURSE_VIDEO_FRAME_CAPTURE_KEY.exec(key);
		if (frame?.[1]) {
			await promoteCourseVideoFrameCapture(frame[1]);
			continue;
		}

		const match = COURSE_VIDEO_SOURCE_KEY.exec(key);
		if (match?.[1]) {
			const videoId = match[1];
			const sourceKey = courseVideoSourceKey(videoId);

			await syncCourseVideoDuration(videoId);

			await createCourseVideoConvertJob({ videoId, sourceKey });

			const metadata = await getCourseVideoMetadata(sourceKey);
			const thumbnailAt = CourseVideoThumbnailAtZod.safeParse(
				Number(metadata[COURSE_VIDEO_THUMBNAIL_AT_META]),
			);
			if (thumbnailAt.success) {
				await createCourseVideoFrameCaptureJob({
					videoId,
					sourceKey,
					seconds: thumbnailAt.data,
				});
			}
		}
	}
};
