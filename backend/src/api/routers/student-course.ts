import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { getAPI, tryAPI } from "@/api/procedure";
import type { Quiz } from "@/config";
import { schema } from "@/db";
import { db } from "@/services";

export async function getStudentEnrollment(
	studentId: string,
	courseId: string,
) {
	const rows = await getAPI(
		"db-student-course-enrollment",
		db.query.studentCourse.findMany({
			where: {
				studentId,
				courseId,
			},
			limit: 1,
		}),
		[],
	);

	return rows[0] ?? null;
}

export function isEnrollmentExpired(
	enrollment: { expiresAt: Date | null },
	now = new Date(),
) {
	return !!enrollment.expiresAt && enrollment.expiresAt <= now;
}

export async function getModuleCompletions(studentId: string) {
	return await getAPI(
		"db-student-module-completions",
		db.query.studentModuleProgress.findMany({
			where: { studentId },
		}),
		[],
	);
}

export async function getApprovedModuleCompletions(
	studentId: string,
	modules: { id: string; quiz: Quiz[] | null }[],
	completions: Awaited<ReturnType<typeof getModuleCompletions>>,
) {
	const quizModules = modules.filter((module) => module.quiz?.length);
	if (quizModules.length === 0) return completions;

	const answers = await getAPI(
		"db-student-module-quiz-completions",
		db
			.select({
				moduleId: schema.moduleAnwser.moduleId,
				questionId: sql<string>`${schema.moduleAnwser.answer}->>'questionId'`,
				status: schema.moduleAnwser.status,
			})
			.from(schema.moduleAnwser)
			.where(
				and(
					eq(schema.moduleAnwser.studentId, studentId),
					inArray(
						schema.moduleAnwser.moduleId,
						quizModules.map((module) => module.id),
					),
				),
			)
			.orderBy(asc(schema.moduleAnwser.updatedAt)),
		[],
	);
	const statusByQuestion = new Map<string, string>();
	for (const answer of answers) {
		statusByQuestion.set(
			`${answer.moduleId}:${answer.questionId}`,
			answer.status,
		);
	}

	const approvedQuizModuleIds = new Set(
		quizModules
			.filter((module) =>
				module.quiz?.every(
					(question) =>
						statusByQuestion.get(`${module.id}:${question.id}`) === "correct",
				),
			)
			.map((module) => module.id),
	);
	return completions.filter(
		(completion) =>
			!quizModules.some((module) => module.id === completion.moduleId) ||
			approvedQuizModuleIds.has(completion.moduleId),
	);
}

export async function updateStudentCourseCompletion(
	studentId: string,
	courseId: string,
) {
	const [modules, completions] = await Promise.all([
		getAPI(
			"db-student-course-completion-modules",
			db.query.module.findMany({
				where: { course: courseId },
				columns: { id: true, quiz: true },
			}),
			[],
		),
		getModuleCompletions(studentId),
	]);
	const approvedCompletions = await getApprovedModuleCompletions(
		studentId,
		modules,
		completions,
	);
	const completedIds = new Set(
		approvedCompletions.map((completion) => completion.moduleId),
	);
	const completed =
		modules.length > 0 &&
		modules.every((module) => completedIds.has(module.id));

	await tryAPI(
		"db-student-course-completion-update",
		db
			.update(schema.studentCourse)
			.set({ completed })
			.where(
				and(
					eq(schema.studentCourse.studentId, studentId),
					eq(schema.studentCourse.courseId, courseId),
				),
			),
	);
}

export async function getVideoWatches(studentId: string) {
	return await getAPI(
		"db-student-video-watches",
		db.query.studentVideoWatch.findMany({
			where: { studentId },
		}),
		[],
	);
}

export async function getWatchedVideoIds(
	studentId: string,
	videoIds: string[],
) {
	if (videoIds.length === 0) return [];

	return await getAPI(
		"db-student-watched-module-videos",
		db
			.select({ videoId: schema.studentVideoWatch.videoId })
			.from(schema.studentVideoWatch)
			.where(
				and(
					eq(schema.studentVideoWatch.studentId, studentId),
					inArray(schema.studentVideoWatch.videoId, videoIds),
					eq(schema.studentVideoWatch.progress, 100),
				),
			),
		[],
	);
}

export function getModuleUnlock({
	module,
	index,
	modules,
	completedAt,
	enrolledAt,
	now = new Date(),
}: {
	module: { id: string; minGapMinutes: number };
	index: number;
	modules: { id: string }[];
	completedAt: Map<string, Date>;
	enrolledAt: Date;
	now?: Date;
}) {
	if (index === 0) {
		return { locked: false, unlockAt: enrolledAt };
	}

	const previous = modules[index - 1];
	const previousCompletedAt = previous
		? completedAt.get(previous.id)
		: undefined;

	if (!previousCompletedAt) {
		return { locked: true, unlockAt: null };
	}

	const unlockAt = new Date(
		previousCompletedAt.getTime() + module.minGapMinutes * 60_000,
	);

	return { locked: unlockAt > now, unlockAt };
}
