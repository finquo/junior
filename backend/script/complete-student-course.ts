import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import type { Anwser, Quiz } from "@/config";
import { schema } from "@/db";
import { db } from "@/services";

const studentId = "";
const courseId = "";

if (!studentId || !courseId) {
	console.error("Set both `studentId` and `courseId`.");
	process.exit(1);
}

function toCorrectAnswer(question: Quiz): Anwser {
	switch (question.type) {
		case "choices":
			return {
				id: randomUUID(),
				questionId: question.id,
				type: "choices",
				anwser: question.anwser,
			};
		case "options":
			return {
				id: randomUUID(),
				questionId: question.id,
				type: "options",
				anwser: question.anwser,
			};
		case "text":
			return {
				id: randomUUID(),
				questionId: question.id,
				type: "text",
				anwser: question.anwser,
			};
	}
}

const [student, course, modules, videos] = await Promise.all([
	db.query.student.findFirst({
		where: { id: studentId },
		columns: { id: true },
	}),
	db.query.course.findFirst({
		where: { id: courseId },
		columns: { id: true, quiz: true },
	}),
	db.query.module.findMany({
		where: { course: courseId },
		columns: { id: true, quiz: true },
	}),
	db.query.video.findMany({
		where: { course: courseId },
		columns: { id: true },
	}),
]);

if (!student) {
	console.error(`Student not found: ${studentId}`);
	process.exit(1);
}

if (!course) {
	console.error(`Course not found: ${courseId}`);
	process.exit(1);
}

const now = new Date();

const moduleAnswerRows = modules.flatMap((mod) =>
	(mod.quiz ?? []).map((question) => ({
		studentId,
		moduleId: mod.id,
		status: "correct" as const,
		answer: toCorrectAnswer(question),
	})),
);

const courseAnswerRows = (course.quiz ?? []).map((question) => ({
	studentId,
	courseId,
	status: "correct" as const,
	answer: toCorrectAnswer(question),
}));

await db.transaction(async (tx) => {
	await tx
		.insert(schema.studentCourse)
		.values({
			studentId,
			courseId,
			completed: true,
		})
		.onConflictDoUpdate({
			target: [schema.studentCourse.studentId, schema.studentCourse.courseId],
			set: { completed: true },
		});

	if (videos.length > 0) {
		await tx
			.insert(schema.studentVideoWatch)
			.values(
				videos.map((video) => ({
					studentId,
					videoId: video.id,
					progress: 100,
					watchedAt: now,
				})),
			)
			.onConflictDoUpdate({
				target: [
					schema.studentVideoWatch.studentId,
					schema.studentVideoWatch.videoId,
				],
				set: { progress: 100, watchedAt: now },
			});
	}

	if (modules.length > 0) {
		const moduleIds = modules.map((mod) => mod.id);

		await tx
			.insert(schema.studentModuleProgress)
			.values(
				moduleIds.map((moduleId) => ({
					studentId,
					moduleId,
					completedAt: now,
				})),
			)
			.onConflictDoUpdate({
				target: [
					schema.studentModuleProgress.studentId,
					schema.studentModuleProgress.moduleId,
				],
				set: { completedAt: now },
			});

		await tx
			.delete(schema.moduleAnwser)
			.where(
				and(
					eq(schema.moduleAnwser.studentId, studentId),
					inArray(schema.moduleAnwser.moduleId, moduleIds),
				),
			);

		if (moduleAnswerRows.length > 0) {
			await tx.insert(schema.moduleAnwser).values(moduleAnswerRows);
		}
	}

	await tx
		.delete(schema.courseAnwser)
		.where(
			and(
				eq(schema.courseAnwser.studentId, studentId),
				eq(schema.courseAnwser.courseId, courseId),
			),
		);

	if (courseAnswerRows.length > 0) {
		await tx.insert(schema.courseAnwser).values(courseAnswerRows);
	}
});

console.log(
	`completed student=${studentId} course=${courseId} modules=${modules.length} videos=${videos.length} quizzes=${moduleAnswerRows.length + courseAnswerRows.length}`,
);

process.exit(0);
