import { eq, sql } from "drizzle-orm";
import {
	calculatePoints,
	getNextStreak,
	getUtcDay,
	type PointAction,
	pointActions,
} from "@/config/gamification";
import { schema } from "@/db";
import { db } from "@/services";
import { tryAPI } from "../procedure";

export async function recordWatchSeconds(studentId: string, seconds: number) {
	const day = getUtcDay();

	return await tryAPI(
		"db-student-daily-watch-seconds",
		db
			.insert(schema.studentDailyActivity)
			.values({ studentId, day, watchSeconds: seconds })
			.onConflictDoUpdate({
				target: [
					schema.studentDailyActivity.studentId,
					schema.studentDailyActivity.day,
				],
				set: {
					watchSeconds: sql`${schema.studentDailyActivity.watchSeconds} + ${seconds}`,
				},
			}),
	);
}

export async function recordVideoClick(studentId: string) {
	const day = getUtcDay();

	return await tryAPI(
		"db-student-daily-video-clicks",
		db
			.insert(schema.studentDailyActivity)
			.values({ studentId, day, videoClicks: 1 })
			.onConflictDoUpdate({
				target: [
					schema.studentDailyActivity.studentId,
					schema.studentDailyActivity.day,
				],
				set: {
					videoClicks: sql`${schema.studentDailyActivity.videoClicks} + 1`,
				},
			}),
	);
}

export async function recordQuizSubmit(studentId: string) {
	const day = getUtcDay();

	return await tryAPI(
		"db-student-daily-quiz-submits",
		db
			.insert(schema.studentDailyActivity)
			.values({ studentId, day, quizSubmits: 1 })
			.onConflictDoUpdate({
				target: [
					schema.studentDailyActivity.studentId,
					schema.studentDailyActivity.day,
				],
				set: {
					quizSubmits: sql`${schema.studentDailyActivity.quizSubmits} + 1`,
				},
			}),
	);
}

export async function recordPauseTry(studentId: string) {
	const day = getUtcDay();

	return await tryAPI(
		"db-student-daily-pause-tries",
		db
			.insert(schema.studentDailyActivity)
			.values({ studentId, day, pauseTries: 1 })
			.onConflictDoUpdate({
				target: [
					schema.studentDailyActivity.studentId,
					schema.studentDailyActivity.day,
				],
				set: {
					pauseTries: sql`${schema.studentDailyActivity.pauseTries} + 1`,
				},
			}),
	);
}

export async function awardPoints({
	studentId,
	action,
	count = 1,
}: {
	studentId: string;
	action: PointAction;
	count?: number;
}) {
	if (count < 1) return [];

	return await tryAPI(
		"db-student-award-points",
		db.transaction(async (tx) => {
			const student = await tx.query.student.findFirst({
				where: { id: studentId },
				columns: { streak: true, lastActivity: true },
			});
			if (!student) return [];

			const streak = getNextStreak({
				streak: student.streak,
				lastActivity: student.lastActivity,
			});
			const point = calculatePoints({ action, streak });

			const entries = await tx
				.insert(schema.studentPoints)
				.values(
					Array.from({ length: count }, () => ({
						studentId,
						type: pointActions[action].type,
						point,
					})),
				)
				.returning();

			const total = entries.reduce((sum, entry) => sum + entry.point, 0);

			await tx
				.update(schema.student)
				.set({
					points: sql`${schema.student.points} + ${total}`,
					streak,
					lastActivity: new Date(),
				})
				.where(eq(schema.student.id, studentId));

			return entries;
		}),
	);
}
