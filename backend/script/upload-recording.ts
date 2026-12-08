import { readFile } from "node:fs/promises";
import { MEDIA_BUCKET } from "@/aws/config";
import { mediaKey, mediaStorage } from "@/media/config";
import { db } from "@/services";

const slotId = "";
const file = "script/0.ignore.mp4";

const slot = await db.query.slot.findFirst({
	where: { id: slotId },
	columns: { id: true, startTime: true, status: true },
});

if (!slot) {
	console.error(`Slot not found: ${slotId}`);
	process.exit(1);
}

const video = await readFile(file);
const key = mediaKey(slot.id, "videos/0.mp4");
const replaced = await mediaStorage.hasItem(key);

console.log(
	`${replaced ? "Replacing" : "Uploading"} ${MEDIA_BUCKET} ${key} (${video.byteLength} bytes), slot ${slot.status} at ${slot.startTime.toISOString()}`,
);

await mediaStorage.setItemRaw(key, video);

console.log("Done.");

process.exit(0);
