import { readFile } from "node:fs/promises";
import { mediaKey, mediaStorage } from "@/media/config";
import { db } from "@/services";

const slotId = "demo";
const file = "script/0.ignore.mp4";

const slot = await db.query.slot.findFirst({
	where: { id: slotId },
	columns: { id: true },
});

if (!slot) {
	console.error(`Slot not found: ${slotId}`);
	process.exit(1);
}

const video = await readFile(file);
const key = mediaKey(slot.id, "videos/0.mp4");
const replaced = await mediaStorage.hasItem(key);

await mediaStorage.setItemRaw(key, video);

console.log(replaced ? "demo video replaced" : "demo video uploaded");

process.exit(0);
