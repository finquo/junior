import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { bucket } from "@/aws/bucket";
import { MEDIA_BUCKET } from "@/aws/config";
import { db } from "@/services";
import { createCourseVideoFrameCaptureJob } from "@/stream/convert";
import { syncCourseVideoDuration } from "@/stream/duration";
import { courseVideoSourceKey } from "@/stream/paths";

const videoId = "";
const file = "script/video/idk.mp4";
const thumbnailAt = 10;

if (!videoId) {
	console.error("Set `videoId` to the course video to replace.");
	process.exit(1);
}

const video = await db.query.video.findFirst({
	where: { id: videoId },
	columns: { id: true, name: true, duration: true },
});

if (!video) {
	console.error(`Video not found: ${videoId}`);
	process.exit(1);
}

const path = resolve(process.cwd(), file);
const body = await readFile(path);
const key = courseVideoSourceKey(videoId);

// console.log(
// 	`Replacing ${video.name} (${video.id}, ${video.duration ?? "no"}s): s3://${MEDIA_BUCKET}/${key} <- ${path} (${body.byteLength} bytes)`,
// );
console.log("old", video.id, video.name, video.duration);
console.log("new", key, path, body.byteLength);

await bucket.send(
	new PutObjectCommand({
		Bucket: MEDIA_BUCKET,
		Key: key,
		Body: body,
		ContentType: "video/mp4",
	}),
);

console.log("Uploaded. The S3 event re-runs duration sync and HLS conversion.");

const duration = await syncCourseVideoDuration(videoId);
if (duration === null) {
	console.error(
		"Could not read the new video length; `video.duration` is unchanged.",
	);
} else {
	console.log(`Saved duration: ${duration}s.`);
}

// await createCourseVideoFrameCaptureJob({
// 	videoId,
// 	sourceKey: key,
// 	seconds: thumbnailAt,
// });

// console.log(`Capturing a new thumbnail at ${thumbnailAt}s.`);

process.exit(0);
