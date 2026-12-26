import { eq } from "drizzle-orm";
import { type LessonReport, lessonReportSchema } from "@/config/summary";
import { schema } from "@/db";
import { db } from "@/services";

const lessonId = "";

const defaultReport: LessonReport = {
	topicsCovered: [],
	highlights: [],
	buzzwords: [],
	learningOutcomes: [],
	activitiesDone: [],
	homework: [],
};

if (!lessonId) {
	console.error("Set `lessonId` to the lesson you want to update.");
	process.exit(1);
}

const report = lessonReportSchema.parse(defaultReport);

const lesson = await db.query.lesson.findFirst({
	where: { id: lessonId },
	columns: { id: true, name: true },
});

if (!lesson) {
	console.error(`Lesson not found: ${lessonId}`);
	process.exit(1);
}

await db
	.update(schema.lesson)
	.set({ report })
	.where(eq(schema.lesson.id, lesson.id));

console.log(`updated report for lesson=${lesson.id} (${lesson.name})`);

process.exit(0);
