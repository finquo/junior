import { count, eq } from "drizzle-orm";
import z from "zod";
import { schema } from "@/db";
import { UpdateStudentSchema } from "@/db/zod";
import { db } from "@/services";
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
	getModuleCompletions,
	getModuleUnlock,
	getStudentEnrollment,
	getVideoWatches,
	getWatchedVideoIds,
	isEnrollmentExpired,
} from "./student-course";

export const studentRouter = {
	get: studentProcedure.handler(async ({ context }) => {
		return await tryAPI(
			"db-get-student-query",
			db
				.select()
				.from(schema.student)
				.where(eq(schema.student.id, context.user.id)),
		);
	}),
	getMentor: studentProcedure.handler(async ({ context }) => {
		const mentorId = db
			.select({
				mentorId: schema.student.mentorId,
			})
			.from(schema.student)
			.where(eq(schema.student.id, context.user.id));

		return await tryAPI(
			"db-student-get-mentor-query",
			db.select().from(schema.teacher).where(eq(schema.teacher.id, mentorId)),
		);
	}),
	getSupervisor: studentProcedure.handler(async ({ context }) => {
		const supervisorId = db
			.select({
				supervisorId: schema.student.supervisorId,
			})
			.from(schema.student)
			.where(eq(schema.student.id, context.user.id));

		return await tryAPI(
			"db-teacher-get-supervisor-query",
			db
				.select()
				.from(schema.scheduler)
				.where(eq(schema.scheduler.id, supervisorId)),
		);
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
				name: course.name,
				description: course.description,
				language: course.language,
				moduleCount: course.modules?.length ?? 0,
				videoCount: videoTotal[0]?.count ?? 0,
				enrolledAt: enrollment.enrolledAt,
				expiresAt: enrollment.expiresAt,
				isExpired: isEnrollmentExpired(enrollment),
			};
		}),
	getCourseVideoGroups: studentProcedure
		.input(z.object({ courseId: z.string() }))
		.handler(async ({ context, input }) => {
			const enrollment = await getStudentEnrollment(
				context.user.id,
				input.courseId,
			);
			if (!enrollment) return [];

			const [course, modules, videos, completions, watches] = await Promise.all(
				[
					tryAPI(
						"db-student-get-course-video-groups-order-query",
						db.query.course.findFirst({
							where: { id: input.courseId },
							columns: { modules: true },
						}),
					),
					getAPI(
						"db-student-get-course-video-modules-query",
						db.query.module.findMany({ where: { course: input.courseId } }),
						[],
					),
					getAPI(
						"db-student-get-course-videos-query",
						db.query.video.findMany({ where: { course: input.courseId } }),
						[],
					),
					getModuleCompletions(context.user.id),
					getVideoWatches(context.user.id),
				],
			);
			if (!course) return [];

			const completedAt = new Map(
				completions.map((completion) => [
					completion.moduleId,
					completion.completedAt,
				]),
			);
			const watched = new Set(watches.map((watch) => watch.videoId));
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
					videos: [] as {
						id: string;
						name: string;
						description: string | null;
						position: number;
						status: "watched" | "unwatched";
						canWatch: boolean;
					}[],
				};
			});
			const groupById = new Map(groups.map((group) => [group.id, group]));
			const order = orderedModules.flatMap((module) => module.videos ?? []);

			for (const video of orderVideos(videos, order)) {
				const group = groupById.get(video.module);
				if (!group) continue;

				group.videos.push({
					id: video.id,
					name: video.name,
					description: video.description,
					position: group.videos.length + 1,
					status: watched.has(video.id) ? "watched" : "unwatched",
					canWatch: group.canWatch,
				});
			}

			return groups;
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

			const [course, modules, completions] = await Promise.all([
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
			]);
			if (!course) return playbackDenied("not_found");

			const orderedModules = orderModules(modules, course.modules ?? []);
			const index = orderedModules.findIndex(
				(module) => module.id === video.module,
			);
			if (index < 0) return playbackDenied("not_found");

			const currentModule = orderedModules[index];
			if (!currentModule) return playbackDenied("not_found");

			const completedAt = new Map(
				completions.map((completion) => [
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

			await tryAPI(
				"db-student-mark-video-watched",
				db
					.insert(schema.studentVideoWatch)
					.values({
						studentId: context.user.id,
						videoId: input.videoId,
					})
					.onConflictDoNothing(),
			);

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
			}

			return { success: true, moduleCompleted };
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
