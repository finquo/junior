import { and, eq, inArray } from "drizzle-orm";
import { getAPI } from "@/api/procedure";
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
