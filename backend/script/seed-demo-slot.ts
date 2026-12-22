import { schema } from "@/db";
import { db } from "@/services";

const id = "demo";
const studentId = "";
const teacherId = "";
const schedulerId = "";

if (!studentId || !teacherId || !schedulerId) {
	console.error("Set studentId, teacherId, and schedulerId in the script");
	process.exit(1);
}

const now = new Date();
const expectedEndTime = new Date(now.getTime() + 60 * 60_000);

await db
	.insert(schema.slot)
	.values({
		id,
		lessonId: id,
		studentId,
		teacherId,
		schedulerId,
		startTime: now,
		expectedEndTime,
	})
	.onConflictDoNothing();

console.log("demo slot ensured");

process.exit(0);
