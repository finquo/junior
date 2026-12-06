import { and, asc, count, eq, gte, inArray, sql } from "drizzle-orm";
import z from "zod";
import { getUtcDay } from "@/config/gamification";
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
import { orderModules } from "./core/module";
import { orderLessons } from "./core/program";
import { orderVideos } from "./core/video";
import {
	getApprovedModuleCompletions,
	getModuleCompletions,
	getModuleUnlock,
	getStudentEnrollment,
	getVideoWatches,
	getWatchedVideoIds,
	isEnrollmentExpired,
	updateStudentCourseCompletion,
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

		const attended = new Set(context?.data?.attendedLessons ?? []);

		return orderLessons(program?.lessonList ?? [], program?.lessons ?? []).map(
			(lesson, index) => ({
				...lesson,
				position: index + 1,
				attended: attended.has(lesson.id),
			}),
		);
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

				return {
					courseId: enrollment.courseId,
					enrollmentId: enrollment.id,
					completed: enrollment.completed,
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

			return {
				id: course.id,
				enrollmentId: enrollment.id,
				completed: enrollment.completed,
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

		const [videos, modules, watches] = await Promise.all([
			getAPI(
				"db-student-goal-videos",
				db
					.select({ id: schema.video.id })
					.from(schema.video)
					.where(inArray(schema.video.course, courseIds)),
				[],
			),
			getAPI(
				"db-student-goal-modules",
				db
					.select({ id: schema.module.id, quiz: schema.module.quiz })
					.from(schema.module)
					.where(inArray(schema.module.course, courseIds)),
				[],
			),
			getVideoWatches(context.user.id),
		]);

		const videoIds = new Set(videos.map((video) => video.id));
		const watchedVideo = watches.some(
			(watch) => watch.progress > 0 && videoIds.has(watch.videoId),
		);
		const quizModuleIds = modules
			.filter((module) => (module.quiz ?? []).length > 0)
			.map((module) => module.id);

		const answers =
			quizModuleIds.length === 0
				? []
				: await getAPI(
						"db-student-goal-quiz-answers",
						db
							.select({ moduleId: schema.moduleAnwser.moduleId })
							.from(schema.moduleAnwser)
							.where(
								and(
									eq(schema.moduleAnwser.studentId, context.user.id),
									inArray(schema.moduleAnwser.moduleId, quizModuleIds),
								),
							)
							.limit(1),
						[],
					);

		return {
			watchedVideo,
			hasQuiz: quizModuleIds.length > 0,
			quizDone: answers.length > 0,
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
					position: module.position,
					name: module.name,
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

			const [course, modules, completions, watch] = await Promise.all([
				tryAPI(
					"db-student-playback-course",
					db.query.course.findFirst({
						where: { id: video.course },
						columns: { modules: true },
					}),
				),
				getAPI(
					"db-student-playback-modules",
					db.query.module.findMany({ where: { course: video.course } }),
					[],
				),
				getModuleCompletions(context.user.id),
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
			if (!course) return playbackDenied("not_found");

			const orderedModules = orderModules(modules, course.modules ?? []);
			const index = orderedModules.findIndex(
				(module) => module.id === video.module,
			);
			if (index < 0) return playbackDenied("not_found");

			const currentModule = orderedModules[index];
			if (!currentModule) return playbackDenied("not_found");

			const approvedCompletions = await getApprovedModuleCompletions(
				context.user.id,
				orderedModules,
				completions,
			);
			const completedAt = new Map(
				approvedCompletions.map((completion) => [
					completion.moduleId,
					completion.completedAt,
				]),
			);
			const unlock = getModuleUnlock({
				module: currentModule,
				index,
				modules: orderedModules,
				completedAt,
				enrolledAt: enrollment.enrolledAt,
			});
			if (unlock.locked) return playbackDenied("locked");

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

			await tryAPI(
				"db-student-update-video-progress",
				db
					.insert(schema.studentVideoWatch)
					.values({
						studentId: context.user.id,
						videoId: input.videoId,
						progress: input.progress,
					})
					.onConflictDoUpdate({
						target: [
							schema.studentVideoWatch.studentId,
							schema.studentVideoWatch.videoId,
						],
						set: {
							progress: sql`greatest(${schema.studentVideoWatch.progress}, ${input.progress})`,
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
				return { success: false, moduleCompleted: false };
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

			const moduleVideos = await getAPI(
				"db-student-module-video-ids",
				db
					.select({ id: schema.video.id })
					.from(schema.video)
					.where(eq(schema.video.module, video.module)),
				[],
			);
			if (moduleVideos.length === 0) {
				return { success: true, moduleCompleted: false };
			}

			const watched = await getWatchedVideoIds(
				context.user.id,
				moduleVideos.map((row) => row.id),
			);
			const moduleCompleted = watched.length >= moduleVideos.length;

			if (moduleCompleted) {
				await tryAPI(
					"db-student-mark-module-complete",
					db
						.insert(schema.studentModuleProgress)
						.values({
							studentId: context.user.id,
							moduleId: video.module,
						})
						.onConflictDoNothing(),
				);

				await updateStudentCourseCompletion(context.user.id, video.course);
			}

			return { success: true, moduleCompleted };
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
	const enrollment = await getStudentEnrollment(userId, courseId);
	if (!enrollment) return [];

	const [course, modules, videos, completions, watches] = await Promise.all([
		tryAPI(
			"db-student-get-course-video-groups-order-query",
			db.query.course.findFirst({
				where: { id: courseId },
				columns: { modules: true },
			}),
		),
		getAPI(
			"db-student-get-course-video-modules-query",
			db.query.module.findMany({ where: { course: courseId } }),
			[],
		),
		getAPI(
			"db-student-get-course-videos-query",
			db.query.video.findMany({ where: { course: courseId } }),
			[],
		),
		getModuleCompletions(userId),
		getVideoWatches(userId),
	]);
	if (!course) return [];

	const approvedCompletions = await getApprovedModuleCompletions(
		userId,
		modules,
		completions,
	);
	const completedAt = new Map(
		approvedCompletions.map((completion) => [
			completion.moduleId,
			completion.completedAt,
		]),
	);
	const progressByVideo = new Map(
		watches.map((watch) => [watch.videoId, watch.progress]),
	);
	const expired = isEnrollmentExpired(enrollment);
	const now = new Date();
	const orderedModules = orderModules(modules, course.modules ?? []);
	const groups = orderedModules.map((module, index) => {
		const unlock = getModuleUnlock({
			module,
			index,
			modules: orderedModules,
			completedAt,
			enrolledAt: enrollment.enrolledAt,
			now,
		});

		return {
			id: module.id,
			name: module.name,
			description: module.description,
			position: index + 1,
			status: completedAt.has(module.id)
				? ("attended" as const)
				: ("upcoming" as const),
			locked: unlock.locked,
			unlockAt: unlock.unlockAt,
			minGapMinutes: module.minGapMinutes,
			canWatch: !expired && !unlock.locked,
			quiz: (module.quiz ?? []).map(
				({ anwser: _anwser, ...question }) => question,
			),
			videos: [] as {
				id: string;
				name: string;
				description: string | null;
				position: number;
				status: "watched" | "unwatched";
				progress: number;
				canWatch: boolean;
				thumbnailUrl: string | null;
				duration: number | null;
			}[],
		};
	});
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
			id: video.id,
			name: video.name,
			description: video.description,
			position: group.videos.length + 1,
			status:
				(progressByVideo.get(video.id) ?? 0) >= 100 ? "watched" : "unwatched",
			progress: progressByVideo.get(video.id) ?? 0,
			canWatch: group.canWatch,
			thumbnailUrl: thumbnails.get(video.id) ?? null,
			duration: video.duration,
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
