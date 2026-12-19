import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { bucket } from "@/aws/bucket";
import { MEDIA_BUCKET } from "@/aws/config";
import { db } from "@/services";
import { createCourseVideoFrameCaptureJob } from "@/stream/convert";
import { courseVideoSourceKey } from "@/stream/paths";

const videoId = "idk";
const file = "script/video/idk.mp4";
const thumbnailAt = 2;

if (!videoId) {
	console.error("Set `videoId` to the course video to upload.");
	process.exit(1);
}

const video = await db.query.video.findFirst({
	where: { id: videoId },
	columns: { id: true },
});

if (!video) {
	console.error(`Video not found: ${videoId}`);
	process.exit(1);
}

const path = resolve(process.cwd(), file);
const body = await readFile(path);
const key = courseVideoSourceKey(videoId);

console.log(file, `uploaded ${key}, triggered thumbnail at ${thumbnailAt}s`);

await bucket.send(
	new PutObjectCommand({
		Bucket: MEDIA_BUCKET,
		Key: key,
		Body: body,
		ContentType: "video/mp4",
	}),
);

await createCourseVideoFrameCaptureJob({
	videoId,
	sourceKey: key,
	seconds: thumbnailAt,
});

// import { syncCourseVideoDuration } from "@/stream/duration";
// const duration = await syncCourseVideoDuration(videoId);

console.log("Done");

process.exit(0);
