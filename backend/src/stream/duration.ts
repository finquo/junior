import { eq } from "drizzle-orm";
import { schema } from "@/db";
import { db } from "@/services";
import { getCourseVideoDuration } from "./bucket";
import { courseVideoSourceKey } from "./paths";

/**
 * Read the source MP4 length from S3 and save it on the `video` row.
 * Returns the saved seconds, or null when the MP4 has no readable header.
 * Used by the media event Lambda and the manual `stream.syncDuration` API.
 */
export async function syncCourseVideoDuration(videoId: string) {
	const duration = await getCourseVideoDuration(courseVideoSourceKey(videoId));
	if (duration === null) return null;

	const seconds = Math.round(duration);
	await db
		.update(schema.video)
		.set({ duration: seconds })
		.where(eq(schema.video.id, videoId));

	return seconds;
}
