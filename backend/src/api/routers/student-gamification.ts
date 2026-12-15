import { and, eq, inArray, sql } from "drizzle-orm";
import {
	calculatePoints,
	getNextStreak,
	getUtcDay,
	type PointAction,
	pointActions,
} from "@/config/gamification";
import { schema } from "@/db";
import { db } from "@/services";
import { getAPI, tryAPI } from "../procedure";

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

export async function recordClassAttended(studentId: string) {
	const day = getUtcDay();

	return await tryAPI(
		"db-student-daily-classes-attended",
		db
			.insert(schema.studentDailyActivity)
			.values({ studentId, day, classesAttended: 1 })
			.onConflictDoUpdate({
				target: [
					schema.studentDailyActivity.studentId,
					schema.studentDailyActivity.day,
				],
				set: {
					classesAttended: sql`${schema.studentDailyActivity.classesAttended} + 1`,
				},
			}),
	);
}

export async function awardPoints({
	studentId,
	action,
	keys,
}: {
	studentId: string;
	action: PointAction;
	// One award per key, ever. Without keys it awards once per call.
	keys?: string[];
}) {
	if (keys?.length === 0) return [];

	return await tryAPI(
		"db-student-award-points",
		db.transaction(async (tx) => {
			// Row lock, so two quick requests cannot both pass the key check.
			const [student] = await tx
				.select({
					streak: schema.student.streak,
					lastActivity: schema.student.lastActivity,
				})
				.from(schema.student)
				.where(eq(schema.student.id, studentId))
				.for("update");
			if (!student) return [];

			const streak = getNextStreak({
				streak: student.streak,
				lastActivity: student.lastActivity,
			});
			const point = calculatePoints(action);
			const { type } = pointActions[action];
			const types = keys?.map((key) => `${type}:${key}`) ?? [type];

			const awarded = keys
				? await tx
						.select({ type: schema.studentPoints.type })
						.from(schema.studentPoints)
						.where(
							and(
								eq(schema.studentPoints.studentId, studentId),
								inArray(schema.studentPoints.type, types),
							),
						)
				: [];
			const pending = types.filter(
				(item) => !awarded.some((row) => row.type === item),
			);
			if (pending.length === 0) return [];

			const entries = await tx
				.insert(schema.studentPoints)
				.values(pending.map((item) => ({ studentId, type: item, point })))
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

/** Awards class attendance points, records daily activity, and awards program completion if all lessons are attended. */
export async function awardSlotAttended({
	slotId,
	studentId,
}: {
	slotId: string;
	studentId: string;
}) {
	const entries = await awardPoints({
		studentId,
		action: "classAttended",
		keys: [slotId],
	});
	if (entries && entries.length > 0) {
		await recordClassAttended(studentId);
	}

	const student = await tryAPI(
		"db-student-program-completion-student",
		db.query.student.findFirst({
			where: { id: studentId },
			columns: { program: true, attendedLessons: true },
		}),
	);
	if (!student?.program) return;

	const program = await tryAPI(
		"db-student-program-completion-program",
		db.query.program.findFirst({
			where: { id: student.program },
			columns: { id: true, lessons: true },
		}),
	);
	if (!program || program.lessons.length === 0) return;

	const attendedSlots = await getAPI(
		"db-student-program-completion-slots",
		db
			.select({ lessonId: schema.slot.lessonId })
			.from(schema.slot)
			.where(
				and(
					eq(schema.slot.studentId, studentId),
					eq(schema.slot.status, "attended"),
				),
			),
		[],
	);

	const attended = new Set([
		...(student.attendedLessons ?? []),
		...attendedSlots.map((slot) => slot.lessonId),
	]);
	if (program.lessons.every((lessonId) => attended.has(lessonId))) {
		await awardPoints({
			studentId,
			action: "programCompleted",
			keys: [program.id],
		});
	}
}
