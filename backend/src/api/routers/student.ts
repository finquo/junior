import {
	and,
	asc,
	count,
	desc,
	eq,
	gte,
	inArray,
	isNotNull,
	isNull,
	sql,
} from "drizzle-orm";
import { getCountryCurrency } from "utils";
import z from "zod";
import { getUtcDay, pointActions } from "@/config/gamification";
import { projectLessonSchedule } from "@/config/program";
import { schema } from "@/db";
import { UpdateStudentSchema } from "@/db/zod";
import { db } from "@/services";
import { getCourseVideoThumbnailURL } from "@/stream/bucket";
import {
	COURSE_VIDEO_MANIFEST_PATH,
	COURSE_VIDEO_SOURCE_PATH,
	getCourseVideoFileUrl,
} from "@/stream/paths";
import { createStreamToken } from "@/stream/token";
import { getAPI, getError, studentProcedure, tryAPI } from "../procedure";
import { orderLessons } from "./core/program";
import { orderVideos } from "./core/video";
import {
	getCourseState,
	getStudentEnrollment,
	isEnrollmentExpired,
} from "./student-course";
import {
	awardPoints,
	recordPauseTry,
	recordVideoClick,
	recordWatchSeconds,
} from "./student-gamification";

export const studentRouter = {
	get: studentProcedure.handler(async ({ context }) => {
		return await tryAPI(
			"db-get-student-query",
			db.query.student.findFirst({
				where: { id: context.user.id },
			}),
		);
	}),
	getMentor: studentProcedure.handler(async ({ context }) => {
		const student = await tryAPI(
			"db-get-student-mentor-query",
			db.query.student.findFirst({
				where: { id: context.user.id },
				with: {
					mentor: true,
				},
			}),
		);

		return student?.mentor;
	}),
	getSupervisor: studentProcedure.handler(async ({ context }) => {
		const student = await tryAPI(
			"db-get-student-supervisor-query",
			db.query.student.findFirst({
				where: { id: context.user.id },
				with: {
					supervisor: true,
				},
			}),
		);

		return student?.supervisor;
	}),
	getSlots: studentProcedure.handler(async ({ context }) => {
		return await getAPI(
			"db-student-get-slots-query",
			db
				.select()
				.from(schema.slot)
				.where(eq(schema.slot.studentId, context.user.id)),
			[],
		);
	}),
	getSlot: studentProcedure
		.input(z.object({ id: z.string() }))
		.handler(async ({ context, input }) => {
			return await tryAPI(
				"db-student-get-slot-query",
				db.query.slot.findFirst({
					where: { id: input.id, studentId: context.user.id },
				}),
			);
		}),
	getSlotQuizResults: studentProcedure
		.input(z.object({ slotId: z.string() }))
		.handler(async ({ context, input }) => {
			const slot = await tryAPI(
				"db-student-slot-quiz-slot",
				db.query.slot.findFirst({
					where: { id: input.slotId, studentId: context.user.id },
					columns: { lessonId: true },
				}),
			);
			if (!slot) throw getError("NOT_FOUND", "Slot not found");

			const [lesson, rows] = await Promise.all([
				tryAPI(
					"db-student-slot-quiz-lesson",
					db.query.lesson.findFirst({
						where: { id: slot.lessonId },
						columns: { quiz: true },
					}),
				),
				getAPI(
					"db-student-slot-quiz-answers",
					db
						.select()
						.from(schema.lessonAnwser)
						.where(
							and(
								eq(schema.lessonAnwser.studentId, context.user.id),
								eq(schema.lessonAnwser.lessonId, slot.lessonId),
							),
						)
						.orderBy(schema.lessonAnwser.createdAt),
					[],
				),
			]);

			const quiz = (lesson?.quiz ?? []).map(
				({ anwser: _anwser, ...question }) => question,
			);
			const answers = rows.flatMap((row) =>
				row.answer
					? [
							{
								questionId: row.answer.questionId,
								status: row.status,
								answer: row.answer,
							},
						]
					: [],
			);

			return {
				quiz,
				answers,
			};
		}),
	rateSlot: studentProcedure
		.input(
			z.object({
				id: z.string(),
				rating: z.number().int().min(1).max(5),
			}),
		)
		.handler(async ({ context, input }) => {
			const updated = await tryAPI(
				"db-student-rate-slot",
				db
					.update(schema.slot)
					.set({ rating: input.rating })
					.where(
						and(
							eq(schema.slot.id, input.id),
							eq(schema.slot.studentId, context.user.id),
						),
					)
					.returning(),
			);

			if (!updated || updated.length === 0) {
				throw getError("NOT_FOUND", "Slot not found");
			}
			return updated[0];
		}),
	requestReschedule: studentProcedure
		.input(z.object({ id: z.string() }))
		.handler(async ({ context, input }) => {
			return await tryAPI(
				"db-student-request-reschedule-slot",
				db
					.update(schema.slot)
					.set({ status: "request_reschedule" })
					.where(
						and(
							eq(schema.slot.id, input.id),
							eq(schema.slot.studentId, context.user.id),
						),
					)
					.returning(),
			);
		}),
	rescheduleLesson: studentProcedure
		.input(
			z.object({
				lessonId: z.string(),
				timestamp: z.coerce.date().nullable(),
			}),
		)
		.handler(async ({ context, input }) => {
			if (!context?.data?.program) {
				throw getError("BAD_REQUEST", "No program assigned");
			}

			const program = await tryAPI(
				"db-student-reschedule-lesson-program",
				db.query.program.findFirst({
					where: { id: context.data.program },
					columns: { lessons: true },
				}),
			);

			if (!program?.lessons?.includes(input.lessonId)) {
				throw getError("BAD_REQUEST", "Lesson is not part of your program");
			}

			const existingSlot = await tryAPI(
				"db-student-reschedule-lesson-slot",
				db.query.slot.findFirst({
					where: {
						studentId: context.user.id,
						lessonId: input.lessonId,
					},
					columns: { id: true },
				}),
			);

			if (existingSlot) {
				throw getError(
					"BAD_REQUEST",
					"This lesson already has a scheduled slot. Request a reschedule on the slot instead.",
				);
			}

			const current = context.data.rescheduled ?? [];
			const filtered = current.filter(
				(entry) => entry.lessonId !== input.lessonId,
			);
			const next =
				input.timestamp === null
					? filtered
					: [
							...filtered,
							{
								lessonId: input.lessonId,
								timestamp: input.timestamp.toISOString(),
							},
						];

			return await tryAPI(
				"db-student-reschedule-lesson-update",
				db
					.update(schema.student)
					.set({ rescheduled: next })
					.where(eq(schema.student.id, context.user.id))
					.returning(),
			);
		}),
	getProgram: studentProcedure.handler(async ({ context }) => {
		if (!context?.data?.program) return null;

		return await tryAPI(
			"db-student-get-program-query",
			db.query.program.findFirst({
				where: { id: context.data.program },
				columns: {
					name: true,
					description: true,
					materials: true,
					lessons: true,
				},
			}),
		);
	}),
	getLessons: studentProcedure.handler(async ({ context }) => {
		if (!context?.data?.program) return [];

		const program = await tryAPI(
			"db-student-get-lessons-order-query",
			db.query.program.findFirst({
				where: { id: context.data.program },
				columns: { lessons: true },
				with: {
					lessonList: true,
				},
			}),
		);

		// The meeting-end and zoom paths mark the slot attended without updating
		// `student.attendedLessons`, so an attended slot also counts as attended.
		const attendedSlots = await getAPI(
			"db-student-get-lessons-attended-slots",
			db
				.select({ lessonId: schema.slot.lessonId })
				.from(schema.slot)
				.where(
					and(
						eq(schema.slot.studentId, context.user.id),
						eq(schema.slot.status, "attended"),
					),
				),
			[],
		);
		const attended = new Set([
			...(context?.data?.attendedLessons ?? []),
			...attendedSlots.map((slot) => slot.lessonId),
		]);

		return orderLessons(program?.lessonList ?? [], program?.lessons ?? []).map(
			(lesson, index) => ({
				...lesson,
				position: index + 1,
				attended: attended.has(lesson.id),
			}),
		);
	}),
	getProgramSchedule: studentProcedure.handler(async ({ context }) => {
		if (!context?.data?.program) return null;

		const [program, slots, answerRows] = await Promise.all([
			tryAPI(
				"db-student-program-schedule-program",
				db.query.program.findFirst({
					where: { id: context.data.program },
					columns: {
						id: true,
						name: true,
						description: true,
						materials: true,
						lessons: true,
					},
					with: {
						lessonList: true,
					},
				}),
			),
			getAPI(
				"db-student-program-schedule-slots",
				db
					.select()
					.from(schema.slot)
					.where(eq(schema.slot.studentId, context.user.id))
					.orderBy(desc(schema.slot.startTime)),
				[],
			),
			getAPI(
				"db-student-program-schedule-answers",
				db
					.select({
						lessonId: schema.lessonAnwser.lessonId,
						status: schema.lessonAnwser.status,
						answer: schema.lessonAnwser.answer,
					})
					.from(schema.lessonAnwser)
					.where(eq(schema.lessonAnwser.studentId, context.user.id)),
				[],
			),
		]);

		if (!program) return null;

		const attended = new Set([
			...(context.data.attendedLessons ?? []),
			...slots
				.filter((slot) => slot.status === "attended")
				.map((slot) => slot.lessonId),
		]);

		const slotsByLesson = new Map<string, typeof slots>();
		for (const slot of slots) {
			const list = slotsByLesson.get(slot.lessonId);
			if (list) list.push(slot);
			else slotsByLesson.set(slot.lessonId, [slot]);
		}

		const quizStatsByLesson = new Map<
			string,
			{ answeredCount: number; correctCount: number }
		>();
		for (const row of answerRows) {
			if (!row.answer) continue;
			const current = quizStatsByLesson.get(row.lessonId) ?? {
				answeredCount: 0,
				correctCount: 0,
			};
			current.answeredCount += 1;
			if (row.status === "correct") {
				current.correctCount += 1;
			}
			quizStatsByLesson.set(row.lessonId, current);
		}

		const orderedLessons = orderLessons(
			program.lessonList ?? [],
			program.lessons ?? [],
		);

		const projected = projectLessonSchedule({
			lessons: orderedLessons,
			startAt: context.data.startAt,
			slots,
			rescheduled: context.data.rescheduled ?? [],
		});

		const rows = projected.map((item) => {
			const lessonSlots = slotsByLesson.get(item.lesson.id) ?? [];
			const totalQuestions = item.lesson.quiz?.length ?? 0;
			const stats = quizStatsByLesson.get(item.lesson.id) ?? {
				answeredCount: 0,
				correctCount: 0,
			};
			const pointsPerCorrect = pointActions.lessonQuizCorrect.points;

			return {
				lesson: {
					id: item.lesson.id,
					name: item.lesson.name,
					description: item.lesson.description,
					language: item.lesson.language,
					position: item.position,
					attended: attended.has(item.lesson.id),
				},
				date: item.date,
				source: item.source,
				outOfOrder: item.outOfOrder,
				latestSlot: lessonSlots[0] ?? null,
				previousSlots: lessonSlots.slice(1),
				quiz: {
					totalQuestions,
					answeredCount: stats.answeredCount,
					correctCount: stats.correctCount,
					earnedPoints: stats.correctCount * pointsPerCorrect,
					totalPoints: totalQuestions * pointsPerCorrect,
				},
			};
		});

		return {
			program: {
				id: program.id,
				name: program.name,
				description: program.description,
				materials: program.materials,
				lessons: program.lessons,
			},
			rows,
		};
	}),
	getCourses: studentProcedure.handler(async ({ context }) => {
		const enrollments = await getAPI(
			"db-student-courses-query",
			db.query.studentCourse.findMany({
				where: { studentId: context.user.id },
				with: { courseInfo: true },
				orderBy: { enrolledAt: "desc" },
			}),
			[],
		);

		return await Promise.all(
			enrollments.map(async (enrollment) => {
				const [videoTotal] = await getAPI(
					"db-student-course-video-count-query",
					db
						.select({ count: count() })
						.from(schema.video)
						.where(eq(schema.video.course, enrollment.courseId)),
					[{ count: 0 }],
				);

				const completed =
					enrollment.completed ||
					((await getCourseState(context.user.id, enrollment.courseId))
						?.completed ??
						false);

				return {
					courseId: enrollment.courseId,
					enrollmentId: enrollment.id,
					completed,
					name: enrollment.courseInfo?.name ?? "Unknown course",
					description: enrollment.courseInfo?.description ?? null,
					language: enrollment.courseInfo?.language ?? "en-IN",
					enrolledAt: enrollment.enrolledAt,
					expiresAt: enrollment.expiresAt,
					isExpired: isEnrollmentExpired(enrollment),
					moduleCount: enrollment.courseInfo?.modules?.length ?? 0,
					videoCount: videoTotal?.count ?? 0,
				};
			}),
		);
	}),
	getAvailableCourses: studentProcedure.handler(async ({ context }) => {
		const [enrollments, allCourses] = await Promise.all([
			getAPI(
				"db-student-enrolled-course-ids-query",
				db.query.studentCourse.findMany({
					where: { studentId: context.user.id },
					columns: { courseId: true },
				}),
				[],
			),
			getAPI(
				"db-student-available-courses-query",
				db.query.course.findMany({
					columns: {
						id: true,
						name: true,
						description: true,
						language: true,
						price: true,
					},
					orderBy: { createdAt: "desc" },
				}),
				[],
			),
		]);

		const owned = new Set(enrollments.map((e) => e.courseId));
		const currency =
			context.data?.currency ??
			(context.data?.country
				? getCountryCurrency(context.data.country)
				: undefined);

		return allCourses
			.filter((row) => !owned.has(row.id))
			.filter((row) =>
				currency
					? (row.price[currency] ?? 0) > 0
					: Object.values(row.price).some((p) => (p ?? 0) > 0),
			)
			.map((row) => ({
				id: row.id,
				name: row.name,
				description: row.description,
				language: row.language,
			}));
	}),
	getPointsBreakdown: studentProcedure.handler(async ({ context }) => {
		const rows = await getAPI(
			"db-student-points-breakdown-query",
			db
				.select({
					type: schema.studentPoints.type,
					point: schema.studentPoints.point,
				})
				.from(schema.studentPoints)
				.where(eq(schema.studentPoints.studentId, context.user.id)),
			[],
		);

		const totals: Record<string, number> = {};
		for (const row of rows) {
			const baseType = row.type.split(":")[0] ?? row.type;
			totals[baseType] = (totals[baseType] ?? 0) + row.point;
		}

		return Object.entries(totals).map(([type, points]) => ({
			type,
			points,
		}));
	}),
	getCourseMeta: studentProcedure
		.input(z.object({ courseId: z.string() }))
		.handler(async ({ context, input }) => {
			const enrollment = await getStudentEnrollment(
				context.user.id,
				input.courseId,
			);
			if (!enrollment) return null;

			const [course, videoTotal] = await Promise.all([
				tryAPI(
					"db-student-get-course-meta-query",
					db.query.course.findFirst({
						where: { id: input.courseId },
						columns: {
							id: true,
							name: true,
							description: true,
							language: true,
							quiz: true,
							modules: true,
						},
					}),
				),
				getAPI(
					"db-student-get-course-video-count-query",
					db
						.select({ count: count() })
						.from(schema.video)
						.where(eq(schema.video.course, input.courseId)),
					[{ count: 0 }],
				),
			]);
			if (!course) return null;
			const state = await getCourseState(context.user.id, input.courseId);

			return {
				id: course.id,
				enrollmentId: enrollment.id,
				completed: state?.completed ?? enrollment.completed,
				modulesDone: state?.modulesDone ?? false,
				name: course.name,
				description: course.description,
				language: course.language,
				quiz: (course.quiz ?? []).map(
					({ anwser: _anwser, ...question }) => question,
				),
				moduleCount: course.modules?.length ?? 0,
				videoCount: videoTotal[0]?.count ?? 0,
				enrolledAt: enrollment.enrolledAt,
				expiresAt: enrollment.expiresAt,
				isExpired: isEnrollmentExpired(enrollment),
			};
		}),
	getCourseVideoGroups: studentProcedure
		.input(z.object({ courseId: z.string() }))
		.handler(({ context, input }) =>
			getCourseVideoGroupsFor(context.user.id, input.courseId),
		),
	getModulePage: studentProcedure
		.input(z.object({ moduleId: z.string() }))
		.handler(async ({ context, input }) => {
			const module = await tryAPI(
				"db-student-module-page",
				db.query.module.findFirst({
					where: { id: input.moduleId },
					columns: { course: true },
				}),
			);
			if (!module) return null;

			const modules = await getCourseVideoGroupsFor(
				context.user.id,
				module.course,
			);
			return {
				courseId: module.course,
				modules,
			};
		}),
	getQuizVideos: studentProcedure
		.input(z.object({ moduleId: z.string() }))
		.handler(async ({ context, input }) => {
			const module = await tryAPI(
				"db-student-quiz-videos-module",
				db.query.module.findFirst({
					where: { id: input.moduleId },
					columns: { course: true },
				}),
			);
			if (!module) throw getError("NOT_FOUND", "Module not found");

			const enrollment = await getStudentEnrollment(
				context.user.id,
				module.course,
			);
			if (!enrollment) throw getError("FORBIDDEN", "Course not assigned");

			return await getAPI(
				"db-student-quiz-videos",
				db
					.select({
						quizId: schema.video.quizId,
						id: schema.video.id,
						name: schema.video.name,
						duration: schema.video.duration,
					})
					.from(schema.video)
					.where(
						and(
							eq(schema.video.module, input.moduleId),
							isNotNull(schema.video.quizId),
						),
					),
				[],
			);
		}),
	getVideoPage: studentProcedure
		.input(z.object({ videoId: z.string() }))
		.handler(async ({ context, input }) => {
			const video = await tryAPI(
				"db-student-video-page-video",
				db.query.video.findFirst({ where: { id: input.videoId } }),
			);
			if (!video) throw getError("NOT_FOUND", "Video not found");

			const modules = await getCourseVideoGroupsFor(
				context.user.id,
				video.course,
			);
			return { courseId: video.course, modules };
		}),
	getTodayGoal: studentProcedure.handler(async ({ context }) => {
		const enrollments = await getAPI(
			"db-student-goal-enrollments",
			db.query.studentCourse.findMany({
				where: { studentId: context.user.id },
				columns: { courseId: true },
			}),
			[],
		);
		const courseIds = enrollments.map((enrollment) => enrollment.courseId);
		if (courseIds.length === 0) {
			return { watchedVideo: false, hasQuiz: false, quizDone: false };
		}

		const [modules, activity] = await Promise.all([
			getAPI(
				"db-student-goal-modules",
				db
					.select({ quiz: schema.module.quiz })
					.from(schema.module)
					.where(inArray(schema.module.course, courseIds)),
				[],
			),
			getAPI(
				"db-student-goal-activity",
				db
					.select({
						videoClicks: schema.studentDailyActivity.videoClicks,
						quizSubmits: schema.studentDailyActivity.quizSubmits,
					})
					.from(schema.studentDailyActivity)
					.where(
						and(
							eq(schema.studentDailyActivity.studentId, context.user.id),
							eq(schema.studentDailyActivity.day, getUtcDay()),
						),
					),
				[],
			),
		]);
		const today = activity[0];

		return {
			watchedVideo: (today?.videoClicks ?? 0) > 0,
			hasQuiz: modules.some((module) => (module.quiz ?? []).length > 0),
			quizDone: (today?.quizSubmits ?? 0) > 0,
		};
	}),
	getCourseContext: studentProcedure
		.input(
			z.union([
				z.strictObject({ courseId: z.string() }),
				z.strictObject({ moduleId: z.string() }),
				z.strictObject({ videoId: z.string() }),
			]),
		)
		.handler(async ({ input }) => {
			if ("courseId" in input) {
				return {
					courseId: input.courseId,
					moduleId: null,
					videoId: null,
				};
			}
			if ("moduleId" in input) {
				const module = await tryAPI(
					"db-student-context-module",
					db.query.module.findFirst({
						where: { id: input.moduleId },
						columns: { course: true },
					}),
				);
				return {
					courseId: module?.course ?? null,
					moduleId: input.moduleId,
					videoId: null,
				};
			}
			const video = await tryAPI(
				"db-student-context-video",
				db.query.video.findFirst({
					where: { id: input.videoId },
					columns: { course: true, module: true },
				}),
			);
			return {
				courseId: video?.course ?? null,
				moduleId: video?.module ?? null,
				videoId: input.videoId,
			};
		}),
	getCourseStepper: studentProcedure
		.input(
			z.union([
				z.strictObject({ courseId: z.string() }),
				z.strictObject({ moduleId: z.string() }),
				z.strictObject({ videoId: z.string() }),
			]),
		)
		.handler(async ({ context, input }) => {
			let courseId: string | null = null;

			if ("courseId" in input) courseId = input.courseId;
			if ("moduleId" in input) {
				const module = await tryAPI(
					"db-student-stepper-module",
					db.query.module.findFirst({
						where: { id: input.moduleId },
						columns: { course: true },
					}),
				);
				courseId = module?.course ?? null;
			}
			if ("videoId" in input) {
				const video = await tryAPI(
					"db-student-stepper-video",
					db.query.video.findFirst({
						where: { id: input.videoId },
						columns: { course: true },
					}),
				);
				courseId = video?.course ?? null;
			}
			if (!courseId) return null;

			const modules = await getCourseVideoGroupsFor(context.user.id, courseId);
			const videos = modules.flatMap((module) =>
				module.videos.map((video) => ({ module, video })),
			);
			if (videos.length === 0) return null;

			// The step is the student's current place: the furthest video they
			// have watch progress on. It must not depend on which video, module
			// or course id opened the stepper, so every route shows the same rail.
			const current = videos.findLast(({ video }) => video.progress > 0);
			const value = current
				? current.module.position +
					current.video.position / current.module.videos.length
				: 1;

			return {
				modules: modules.map((module) => ({
					...module,
					videoCount: module.videos.length,
				})),
				value,
			};
		}),
	getPlayback: studentProcedure
		.input(z.object({ videoId: z.string() }))
		.handler(async ({ context, input }) => {
			const video = await tryAPI(
				"db-student-playback-video",
				db.query.video.findFirst({ where: { id: input.videoId } }),
			);
			if (!video) return playbackDenied("not_found");

			const enrollment = await getStudentEnrollment(
				context.user.id,
				video.course,
			);
			if (!enrollment) return playbackDenied("not_enrolled");
			if (isEnrollmentExpired(enrollment)) return playbackDenied("expired");

			const [state, watch] = await Promise.all([
				getCourseState(context.user.id, video.course),
				tryAPI(
					"db-student-playback-watch",
					db.query.studentVideoWatch.findFirst({
						where: {
							studentId: context.user.id,
							videoId: input.videoId,
						},
					}),
				),
			]);
			const current = state?.modules.find(
				(item) => item.module.id === video.module,
			);
			if (!current) return playbackDenied("not_found");
			if (current.locked) return playbackDenied("locked");

			const token = await createStreamToken({
				kind: "student",
				studentId: context.user.id,
				videoId: input.videoId,
			});

			return {
				canWatch: true as const,
				reason: null,
				progress: watch?.progress ?? 0,
				tryAt: video.tryAt,
				sourceUrl: getCourseVideoFileUrl(
					input.videoId,
					COURSE_VIDEO_SOURCE_PATH,
					token,
				),
				manifestUrl: getCourseVideoFileUrl(
					input.videoId,
					COURSE_VIDEO_MANIFEST_PATH,
					token,
				),
			};
		}),
	updateVideoProgress: studentProcedure
		.input(
			z.object({
				videoId: z.string(),
				progress: z.number().int().min(0).max(100),
			}),
		)
		.handler(async ({ context, input }) => {
			const video = await tryAPI(
				"db-student-progress-video",
				db.query.video.findFirst({ where: { id: input.videoId } }),
			);
			if (!video) throw getError("NOT_FOUND", "Video not found");

			const enrollment = await getStudentEnrollment(
				context.user.id,
				video.course,
			);
			if (!enrollment) throw getError("FORBIDDEN", "Course not assigned");
			if (isEnrollmentExpired(enrollment)) return { success: false };

			const state = await getCourseState(context.user.id, video.course);
			if (state?.modules.find((m) => m.module.id === video.module)?.locked) {
				return { success: false };
			}
			// Only markVideoWatched may finish a video, so its points are not lost.
			const progress = Math.min(input.progress, 99);

			await tryAPI(
				"db-student-update-video-progress",
				db
					.insert(schema.studentVideoWatch)
					.values({
						studentId: context.user.id,
						videoId: input.videoId,
						progress,
					})
					.onConflictDoUpdate({
						target: [
							schema.studentVideoWatch.studentId,
							schema.studentVideoWatch.videoId,
						],
						set: {
							progress: sql`greatest(${schema.studentVideoWatch.progress}, ${progress})`,
						},
					}),
			);

			return { success: true };
		}),
	markVideoWatched: studentProcedure
		.input(z.object({ videoId: z.string() }))
		.handler(async ({ context, input }) => {
			const video = await tryAPI(
				"db-student-watched-video",
				db.query.video.findFirst({ where: { id: input.videoId } }),
			);
			if (!video) throw getError("NOT_FOUND", "Video not found");

			const enrollment = await getStudentEnrollment(
				context.user.id,
				video.course,
			);
			if (!enrollment) throw getError("FORBIDDEN", "Course not assigned");
			if (isEnrollmentExpired(enrollment)) {
				return {
					success: false,
					videosCompleted: false,
					moduleCompleted: false,
					courseCompleted: false,
				};
			}
			const before = await getCourseState(context.user.id, video.course);
			if (before?.modules.find((m) => m.module.id === video.module)?.locked) {
				throw getError("FORBIDDEN", "This module is still locked");
			}

			const existing = await tryAPI(
				"db-student-mark-video-watched-existing",
				db.query.studentVideoWatch.findFirst({
					where: {
						studentId: context.user.id,
						videoId: input.videoId,
					},
					columns: { progress: true },
				}),
			);

			await tryAPI(
				"db-student-mark-video-watched",
				db
					.insert(schema.studentVideoWatch)
					.values({
						studentId: context.user.id,
						videoId: input.videoId,
						progress: 100,
					})
					.onConflictDoUpdate({
						target: [
							schema.studentVideoWatch.studentId,
							schema.studentVideoWatch.videoId,
						],
						set: { progress: 100 },
					}),
			);

			if ((existing?.progress ?? 0) < 100) {
				await awardPoints({
					studentId: context.user.id,
					action: "videoWatched",
				});
			}

			// Reading the state saves the module row and course completion.
			const state = await getCourseState(context.user.id, video.course);
			const current = state?.modules.find(
				(item) => item.module.id === video.module,
			);

			return {
				success: true,
				videosCompleted: current?.videosLeft === 0,
				moduleCompleted: current?.completed ?? false,
				courseCompleted: state?.completed ?? false,
			};
		}),
	recordVideoClick: studentProcedure
		.input(z.object({ videoId: z.string() }))
		.handler(async ({ context, input }) => {
			const video = await tryAPI(
				"db-student-video-click-video",
				db.query.video.findFirst({
					where: { id: input.videoId },
					columns: { course: true },
				}),
			);
			if (!video) throw getError("NOT_FOUND", "Video not found");

			const enrollment = await getStudentEnrollment(
				context.user.id,
				video.course,
			);
			if (!enrollment) throw getError("FORBIDDEN", "Course not assigned");
			if (isEnrollmentExpired(enrollment)) return { success: false };

			await recordVideoClick(context.user.id);
			return { success: true };
		}),
	recordWatchTime: studentProcedure
		.input(
			z.object({
				videoId: z.string(),
				seconds: z.number().int().min(1).max(300),
			}),
		)
		.handler(async ({ context, input }) => {
			const video = await tryAPI(
				"db-student-watch-time-video",
				db.query.video.findFirst({
					where: { id: input.videoId },
					columns: { course: true },
				}),
			);
			if (!video) throw getError("NOT_FOUND", "Video not found");

			const enrollment = await getStudentEnrollment(
				context.user.id,
				video.course,
			);
			if (!enrollment) throw getError("FORBIDDEN", "Course not assigned");
			if (isEnrollmentExpired(enrollment)) return { success: false };

			await recordWatchSeconds(context.user.id, input.seconds);
			return { success: true };
		}),
	recordPauseTry: studentProcedure
		.input(z.object({ videoId: z.string() }))
		.handler(async ({ context, input }) => {
			const video = await tryAPI(
				"db-student-pause-try-video",
				db.query.video.findFirst({
					where: { id: input.videoId },
					columns: { course: true },
				}),
			);
			if (!video) throw getError("NOT_FOUND", "Video not found");

			const enrollment = await getStudentEnrollment(
				context.user.id,
				video.course,
			);
			if (!enrollment) throw getError("FORBIDDEN", "Course not assigned");
			if (isEnrollmentExpired(enrollment)) return { success: false };

			await recordPauseTry(context.user.id);
			await awardPoints({
				studentId: context.user.id,
				action: "pauseTry",
				keys: [input.videoId],
			});
			return { success: true };
		}),
	getActivity: studentProcedure
		.input(
			z
				.object({ days: z.number().int().min(1).max(365).optional() })
				.optional(),
		)
		.handler(async ({ context, input }) => {
			const from = new Date();
			from.setUTCDate(from.getUTCDate() - (input?.days ?? 365));

			return await getAPI(
				"db-student-daily-activity",
				db
					.select()
					.from(schema.studentDailyActivity)
					.where(
						and(
							eq(schema.studentDailyActivity.studentId, context.user.id),
							gte(schema.studentDailyActivity.day, getUtcDay(from)),
						),
					)
					.orderBy(asc(schema.studentDailyActivity.day)),
				[],
			);
		}),
	/** Dev helper: turn onboarding back off so it can be tested again. */
	resetOnboarding: studentProcedure.handler(async ({ context }) => {
		if (process.env.ENVIRONMENT === "production")
			throw getError("FORBIDDEN", "Not available in production");

		return await tryAPI(
			"db-student-reset-onboarding",
			db
				.update(schema.student)
				.set({ onboarded: false })
				.where(eq(schema.student.id, context.user.id))
				.returning(),
		);
	}),
	/** Called by the last onboarding step; `student/layout` redirects until it is set. */
	completeOnboarding: studentProcedure.handler(async ({ context }) => {
		return await tryAPI(
			"db-student-complete-onboarding",
			db
				.update(schema.student)
				.set({ onboarded: true })
				.where(eq(schema.student.id, context.user.id))
				.returning(),
		);
	}),
	update: studentProcedure
		.input(
			UpdateStudentSchema.pick({
				address: true,
				currentAddress: true,
				age: true,
				country: true,
				grade: true,
				schooling: true,
				languages: true,
			}),
		)
		.handler(async ({ context, input }) => {
			return await tryAPI(
				"db-student-update",
				db
					.update(schema.student)
					.set(input)
					.where(eq(schema.student.id, context.user.id))
					.returning(),
			);
		}),
};

async function getCourseVideoGroupsFor(userId: string, courseId: string) {
	const state = await getCourseState(userId, courseId);
	if (!state) return [];

	const { videos, watchByVideo } = state;
	const expired = isEnrollmentExpired(state.enrollment);
	const orderedModules = state.modules.map((item) => item.module);
	const groups = state.modules.map((item) => ({
		id: item.module.id,
		name: item.module.name,
		description: item.module.description,
		position: item.position,
		status: item.completed ? ("attended" as const) : ("upcoming" as const),
		videosCompleted: item.videosLeft === 0,
		videosLeft: item.videosLeft,
		quizState: item.quizState,
		locked: item.locked,
		lockReason: item.lockReason,
		blockedBy: item.blockedBy,
		unlockAt: item.unlockAt,
		minGapMinutes: item.module.minGapMinutes,
		canWatch: !expired && !item.locked,
		quiz: (item.module.quiz ?? []).map(
			({ anwser: _anwser, ...question }) => question,
		),
		videos: [] as ((typeof videos)[number] & {
			position: number;
			status: "watched" | "unwatched";
			progress: number;
			canWatch: boolean;
			thumbnailUrl: string | null;
		})[],
	}));
	const groupById = new Map(groups.map((group) => [group.id, group]));
	const order = orderedModules.flatMap((module) => module.videos ?? []);
	const thumbnails = new Map(
		await Promise.all(
			videos.map(
				async (video) =>
					[
						video.id,
						await getAPI(
							"aws-s3-presign-student-course-video-thumbnail",
							getCourseVideoThumbnailURL(video.id),
							null,
						),
					] as const,
			),
		),
	);

	for (const video of orderVideos(videos, order)) {
		const group = groupById.get(video.module);
		if (!group) continue;

		group.videos.push({
			...video,
			position: group.videos.length + 1,
			status:
				(watchByVideo.get(video.id)?.progress ?? 0) >= 100
					? "watched"
					: "unwatched",
			progress: watchByVideo.get(video.id)?.progress ?? 0,
			canWatch: group.canWatch,
			thumbnailUrl: thumbnails.get(video.id) ?? null,
		});
	}

	return groups;
}

function playbackDenied(
	reason: "not_found" | "not_enrolled" | "expired" | "locked",
) {
	return {
		canWatch: false as const,
		reason,
		sourceUrl: null,
		manifestUrl: null,
	};
}
