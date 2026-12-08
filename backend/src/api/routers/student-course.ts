import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { getAPI, tryAPI } from "@/api/procedure";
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

type QuizState = "none" | "todo" | "retake" | "review" | "passed";

function getQuizProgress(
	questionIds: string[],
	statuses: Map<string, string>,
): QuizState {
	if (questionIds.length === 0) return "none";

	const found = questionIds.map((id) => statuses.get(id));
	if (found.some((status) => !status)) return "todo";
	if (found.every((status) => status === "correct")) return "passed";
	const retake = ["wrong", "partially_correct", "retake"];
	if (found.some((status) => retake.includes(status ?? ""))) return "retake";
	return "review";
}

/**
 * The only place that decides what is complete or locked. Every screen and
 * every gated API reads from here.
 *
 * - Video: progress 100.
 * - Module: videos finished (remembered once reached) and quiz passed.
 * - Unlock: previous module complete, then its gap. A finished module never
 *   locks again.
 * - Course: every module complete and the course quiz passed.
 */
export async function getCourseState(studentId: string, courseId: string) {
	const enrollment = await getStudentEnrollment(studentId, courseId);
	if (!enrollment) return null;

	const [course, modules, videos, watches, rows] = await Promise.all([
		tryAPI(
			"db-course-state-course",
			db.query.course.findFirst({
				where: { id: courseId },
				columns: { modules: true, quiz: true },
			}),
		),
		getAPI(
			"db-course-state-modules",
			db.query.module.findMany({ where: { course: courseId } }),
			[],
		),
		getAPI(
			"db-course-state-videos",
			db.query.video.findMany({ where: { course: courseId } }),
			[],
		),
		getAPI(
			"db-course-state-watches",
			db.query.studentVideoWatch.findMany({ where: { studentId } }),
			[],
		),
		getAPI(
			"db-course-state-module-rows",
			db.query.studentModuleProgress.findMany({ where: { studentId } }),
			[],
		),
	]);
	if (!course) return null;

	const [moduleAnswers, courseAnswers] = await Promise.all([
		modules.length === 0
			? []
			: getAPI(
					"db-course-state-module-answers",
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
									modules.map((module) => module.id),
								),
							),
						)
						.orderBy(asc(schema.moduleAnwser.updatedAt)),
					[],
				),
		getAPI(
			"db-course-state-course-answers",
			db
				.select({
					questionId: sql<string>`${schema.courseAnwser.answer}->>'questionId'`,
					status: schema.courseAnwser.status,
				})
				.from(schema.courseAnwser)
				.where(
					and(
						eq(schema.courseAnwser.studentId, studentId),
						eq(schema.courseAnwser.courseId, courseId),
					),
				)
				.orderBy(asc(schema.courseAnwser.updatedAt)),
			[],
		),
	]);

	const watchByVideo = new Map(watches.map((watch) => [watch.videoId, watch]));
	const rowByModule = new Map(rows.map((row) => [row.moduleId, row]));
	const moduleStatuses = new Map(
		moduleAnswers.map((answer) => [
			`${answer.moduleId}:${answer.questionId}`,
			answer.status,
		]),
	);
	const position = new Map(
		(course.modules ?? []).map((id, index) => [id, index]),
	);
	const ordered = [...modules].sort(
		(a, b) =>
			(position.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
			(position.get(b.id) ?? Number.MAX_SAFE_INTEGER),
	);

	const now = new Date();
	const states: {
		module: (typeof modules)[number];
		position: number;
		videosLeft: number;
		quizState: QuizState;
		completed: boolean;
		completedAt: Date | null;
		locked: boolean;
		lockReason: "previous" | "timer" | null;
		unlockAt: Date | null;
		blockedBy: {
			id: string;
			name: string;
			position: number;
			videosLeft: number;
			quizState: QuizState;
		} | null;
	}[] = [];
	const missingRows: { moduleId: string; completedAt: Date }[] = [];

	for (const [index, module] of ordered.entries()) {
		const previous = states[index - 1];
		const moduleVideos = videos.filter((video) => video.module === module.id);
		const questionIds = (module.quiz ?? []).map((question) => question.id);
		const quizState = getQuizProgress(
			questionIds.map((id) => `${module.id}:${id}`),
			moduleStatuses,
		);
		const row = rowByModule.get(module.id);
		const unwatched = moduleVideos.filter(
			(video) => (watchByVideo.get(video.id)?.progress ?? 0) < 100,
		);
		const videosLeft = row ? 0 : unwatched.length;
		const quizDone = quizState === "none" || quizState === "passed";
		const empty = moduleVideos.length === 0 && questionIds.length === 0;

		let completedAt = row?.completedAt ?? null;
		// The row can be missing even though the work is done, so repair it.
		if (!row && !empty && videosLeft === 0) {
			const watchedAt = moduleVideos.map(
				(video) => watchByVideo.get(video.id)?.watchedAt.getTime() ?? 0,
			);
			if (moduleVideos.length > 0) {
				completedAt = new Date(Math.max(...watchedAt));
			} else if (quizDone) {
				completedAt = now;
			}
			if (completedAt) {
				missingRows.push({ moduleId: module.id, completedAt });
			}
		}

		// An empty module has nothing to do, so it passes the previous one on.
		const completed = empty
			? (previous?.completed ?? true)
			: videosLeft === 0 && quizDone;
		if (empty) {
			completedAt = completed
				? (previous?.completedAt ?? enrollment.enrolledAt)
				: null;
		}

		let lockReason: "previous" | "timer" | null = null;
		let unlockAt: Date | null = enrollment.enrolledAt;
		if (previous && !row) {
			if (!previous.completed || !previous.completedAt) {
				lockReason = "previous";
				unlockAt = null;
			} else {
				unlockAt = new Date(
					previous.completedAt.getTime() + module.minGapMinutes * 60_000,
				);
				if (unlockAt > now) lockReason = "timer";
			}
		}

		const blocker =
			lockReason === "previous"
				? states.findLast(
						(state) =>
							!state.completed &&
							(state.videosLeft > 0 ||
								!["none", "passed"].includes(state.quizState)),
					)
				: undefined;

		states.push({
			module,
			position: index + 1,
			videosLeft,
			quizState,
			completed,
			completedAt,
			locked: lockReason !== null,
			lockReason,
			unlockAt,
			blockedBy: blocker
				? {
						id: blocker.module.id,
						name: blocker.module.name,
						position: blocker.position,
						videosLeft: blocker.videosLeft,
						quizState: blocker.quizState,
					}
				: null,
		});
	}

	if (missingRows.length > 0) {
		await tryAPI(
			"db-course-state-repair-module-rows",
			db
				.insert(schema.studentModuleProgress)
				.values(missingRows.map((row) => ({ studentId, ...row })))
				.onConflictDoNothing(),
		);
	}

	const courseQuizState = getQuizProgress(
		(course.quiz ?? []).map((question) => question.id),
		new Map(courseAnswers.map((answer) => [answer.questionId, answer.status])),
	);
	const modulesDone =
		states.some((state) => state.completed) &&
		states.every((state) => state.completed) &&
		(videos.length > 0 || modules.some((module) => module.quiz?.length));
	const passed =
		modulesDone && (courseQuizState === "none" || courseQuizState === "passed");

	// Completion is only ever added here, so later content edits never take a
	// finished course away.
	if (passed && !enrollment.completed) {
		await setCourseCompleted(studentId, courseId, true);
	}

	return {
		enrollment,
		modules: states,
		videos,
		watchByVideo,
		modulesDone,
		passed,
		completed: enrollment.completed || passed,
	};
}

async function setCourseCompleted(
	studentId: string,
	courseId: string,
	completed: boolean,
) {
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

/** `revoke` is for staff marking an answer as not correct. */
export async function updateStudentCourseCompletion(
	studentId: string,
	courseId: string,
	{ revoke = false }: { revoke?: boolean } = {},
) {
	const state = await getCourseState(studentId, courseId);
	if (!state) return;

	if (revoke && !state.passed && state.enrollment.completed) {
		await setCourseCompleted(studentId, courseId, false);
	}
}
