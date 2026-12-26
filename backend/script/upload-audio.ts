import { readFile } from "node:fs/promises";
import { MEDIA_BUCKET } from "@/aws/config";
import { mediaKey, mediaStorage } from "@/media/config";
import { db } from "@/services";

const slotId = "";
const index = 0;
const file = "script/audio.ignore.mp3";

if (!slotId) {
	console.error("Set `slotId` to the slot you want to update.");
	process.exit(1);
}

const slot = await db.query.slot.findFirst({
	where: { id: slotId },
	columns: { id: true, startTime: true, status: true },
});

if (!slot) {
	console.error(`Slot not found: ${slotId}`);
	process.exit(1);
}

const audio = await readFile(file);
const key = mediaKey(slot.id, `audios/${index}.mp3`);
const replaced = await mediaStorage.hasItem(key);

console.log(
	`${replaced ? "Replacing" : "Uploading"} ${MEDIA_BUCKET} ${key} (${audio.byteLength} bytes), slot ${slot.status} at ${slot.startTime.toISOString()}`,
);

await mediaStorage.setItemRaw(key, audio);

// const [audioChunkKeys, transcriptChunkKeys] = await Promise.all([
// 	mediaStorage.getKeys(`${slot.id}/audio-chunks/${index}/`),
// 	mediaStorage.getKeys(`${slot.id}/transcript-chunks/${index}/`),
// ]);

// await Promise.all([
// 	...audioChunkKeys.map((chunkKey) => mediaStorage.removeItem(chunkKey)),
// 	...transcriptChunkKeys.map((chunkKey) => mediaStorage.removeItem(chunkKey)),
// ]);

console.log("Done.");

process.exit(0);
