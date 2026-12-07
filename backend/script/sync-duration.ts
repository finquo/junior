import { isNull } from "drizzle-orm";
import { schema } from "@/db";
import { db } from "@/services";
import { syncCourseVideoDuration } from "@/stream/duration";

const videos = await db
	.select({ id: schema.video.id, name: schema.video.name })
	.from(schema.video)
	.where(isNull(schema.video.duration));

console.log(`Found ${videos.length} video(s) with no duration.`);

let synced = 0;
let missing = 0;
let failed = 0;

for (const video of videos) {
	try {
		const seconds = await syncCourseVideoDuration(video.id);
		if (seconds === null) {
			missing++;
			console.log(`[skip] ${video.id} (${video.name}): no readable duration`);
			continue;
		}

		synced++;
		console.log(`[ok] ${video.id} (${video.name}): ${seconds}s`);
	} catch (error) {
		failed++;
		console.error(`[error] ${video.id} (${video.name})`);
		console.error(error);
	}
}

console.log(
	`Done. synced=${synced} missing=${missing} failed=${failed} total=${videos.length}`,
);

process.exit(failed > 0 ? 1 : 0);
