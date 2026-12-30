import { and, asc, count, desc, eq, inArray, sql } from "drizzle-orm";
import z from "zod";
import { getAPI, getError, getRolesProcedure, tryAPI } from "@/api/procedure";
import { anwserZod, type Quiz, quizSubmitZod, quizZod } from "@/config/quiz";
import { schema } from "@/db";
import {
	InsertCourseSchema,
	SelectCourseSchema,
	UpdateCourseSchema,
} from "@/db/zod";
import { db } from "@/services";
import {
	createCourseCertificateUploadURL,
	deleteCourseCertificate,
	getCourseCertificateDownloadURL,
	hasCourseCertificate,
} from "@/stream/bucket";
import { CourseCertificateContentTypeZod } from "@/stream/config";
import { MapRole } from "@/utils/role";
import {
	getCourseState,
	getStudentEnrollment,
	isEnrollmentExpired,
	updateStudentCourseCompletion,
} from "../student-course";
import { awardPoints, recordQuizSubmit } from "../student-gamification";
import { getAutoAnswerStatus, orderModules } from "./module";

const writeRoles = ["admin", "scheduler"] as const;

export const courseRouter = {
	quizCreate: getRolesProcedure([...writeRoles])
		.input(z.object({ courseId: z.string(), quiz: quizZod }))
		.handler(async ({ input }) => {
			const course = await tryAPI(
				"db-core-get-course-quiz",
				db.query.course.findFirst({
					where: { id: input.courseId },
					columns: { quiz: true },
				}),
			);
			if (!course) throw getError("NOT_FOUND", "Course not found");

			return await tryAPI(
				"db-core-append-course-quiz",
				db
					.update(schema.course)
					.set({ quiz: [...(course.quiz ?? []), input.quiz] })
					.where(eq(schema.course.id, input.courseId))
					.returning(),
			);
		}),
	quizUpdate: getRolesProcedure([...writeRoles])
		.input(z.object({ courseId: z.string(), quiz: quizZod }))
		.handler(async ({ input }) => {
			const course = await tryAPI(
				"db-core-get-course-quiz",
				db.query.course.findFirst({
					where: { id: input.courseId },
					columns: { quiz: true },
				}),
			);
			if (!course) throw getError("NOT_FOUND", "Course not found");

			return await tryAPI(
				"db-core-update-course-quiz",
				db
					.update(schema.course)
					.set({
						quiz: (course.quiz ?? []).map((question) =>
							question.id === input.quiz.id ? input.quiz : question,
						),
					})
					.where(eq(schema.course.id, input.courseId))
					.returning(),
			);
		}),
	quizDelete: getRolesProcedure([...writeRoles])
		.input(z.object({ courseId: z.string(), quizId: z.string() }))
		.handler(async ({ input }) => {
			const course = await tryAPI(
				"db-core-get-course-quiz",
				db.query.course.findFirst({
					where: { id: input.courseId },
					columns: { quiz: true },
				}),
			);
			if (!course) throw getError("NOT_FOUND", "Course not found");

			return await tryAPI(
				"db-core-delete-course-quiz",
				db
					.update(schema.course)
					.set({
						quiz: (course.quiz ?? []).filter(
							(question) => question.id !== input.quizId,
						),
					})
					.where(eq(schema.course.id, input.courseId))
					.returning(),
			);
		}),
	quizReorder: getRolesProcedure([...writeRoles])
		.input(z.object({ courseId: z.string(), quizIds: z.string().array() }))
		.handler(async ({ input }) => {
			const course = await tryAPI(
				"db-core-get-course-quiz",
				db.query.course.findFirst({
					where: { id: input.courseId },
					columns: { quiz: true },
				}),
			);
			if (!course) throw getError("NOT_FOUND", "Course not found");

			const quiz = course.quiz ?? [];
			const currentIds = new Set(quiz.map((question) => question.id));
			const nextIds = new Set(input.quizIds);
			if (
				input.quizIds.length !== currentIds.size ||
				nextIds.size !== input.quizIds.length ||
				[...currentIds].some((id) => !nextIds.has(id))
			) {
				throw getError(
					"INPUT_VALIDATION_FAILED",
					"Quiz order must include every question exactly once",
				);
			}

			const byId = new Map(quiz.map((question) => [question.id, question]));
			const ordered = input.quizIds
				.map((id) => byId.get(id))
				.filter((question): question is Quiz => Boolean(question));

			return await tryAPI(
				"db-core-reorder-course-quiz",
				db
					.update(schema.course)
					.set({ quiz: ordered })
					.where(eq(schema.course.id, input.courseId))
					.returning(),
			);
		}),
	reviewAnswers: getRolesProcedure(["admin", "scheduler"]).handler(
		async ({ context }) => {
			return await getAPI(
				"db-core-course-answer-review-list",
				db
					.select({
						id: schema.courseAnwser.id,
						studentId: schema.courseAnwser.studentId,
						studentName: schema.user.name,
						courseId: schema.courseAnwser.courseId,
						courseName: schema.course.name,
						status: schema.courseAnwser.status,
						answer: schema.courseAnwser.answer,
						createdAt: schema.courseAnwser.createdAt,
						updatedAt: schema.courseAnwser.updatedAt,
						quiz: schema.course.quiz,
					})
					.from(schema.courseAnwser)
					.innerJoin(
						schema.student,
						eq(schema.courseAnwser.studentId, schema.student.id),
					)
					.innerJoin(schema.user, eq(schema.student.id, schema.user.id))
					.innerJoin(
						schema.course,
						eq(schema.courseAnwser.courseId, schema.course.id),
					)
					.where(
						MapRole(context.role, {
							admin: undefined,
							scheduler: eq(schema.student.supervisorId, context.user.id),
						}),
					)
					.orderBy(desc(schema.courseAnwser.updatedAt)),
				[],
			);
		},
	),
	gradeAnswer: getRolesProcedure(["admin", "scheduler"])
		.input(z.object({ id: z.string(), status: z.enum(["correct", "wrong"]) }))
		.handler(async ({ context, input }) => {
			const targets = await getAPI(
				"db-core-course-answer-grade-target",
				db
					.select({
						id: schema.courseAnwser.id,
						studentId: schema.courseAnwser.studentId,
						courseId: schema.courseAnwser.courseId,
						status: schema.courseAnwser.status,
						questionId: sql<string>`${schema.courseAnwser.answer}->>'questionId'`,
					})
					.from(schema.courseAnwser)
					.innerJoin(
						schema.student,
						eq(schema.courseAnwser.studentId, schema.student.id),
					)
					.where(
						and(
							eq(schema.courseAnwser.id, input.id),
							MapRole(context.role, {
								admin: undefined,
								scheduler: eq(schema.student.supervisorId, context.user.id),
							}),
						),
					)
					.limit(1),
				[],
			);
			const target = targets[0];
			if (!target) throw getError("NOT_FOUND", "Course answer not found");

			await tryAPI(
				"db-core-course-answer-grade-update",
				db
					.update(schema.courseAnwser)
					.set({ status: input.status })
					.where(eq(schema.courseAnwser.id, input.id)),
			);

			if (input.status === "correct" && target.status !== "correct") {
				await awardPoints({
					studentId: target.studentId,
					action: "courseQuizCorrect",
					keys: [`${target.courseId}:${target.questionId}`],
				});
			}

			await updateStudentCourseCompletion(target.studentId, target.courseId, {
				revoke: input.status !== "correct",
			});
			return { success: true };
		}),
	quizAnswers: getRolesProcedure(["student"])
		.input(z.object({ courseId: z.string() }))
		.handler(async ({ context, input }) => {
			const enrollment = await getStudentEnrollment(
				context.user.id,
				input.courseId,
			);
			if (!enrollment) throw getError("FORBIDDEN", "Course not assigned");

			return await getAPI(
				"db-core-course-quiz-answers",
				db
					.select({
						questionId: sql<string>`${schema.courseAnwser.answer}->>'questionId'`,
						status: schema.courseAnwser.status,
						answer: schema.courseAnwser.answer,
					})
					.from(schema.courseAnwser)
					.where(
						and(
							eq(schema.courseAnwser.studentId, context.user.id),
							eq(schema.courseAnwser.courseId, input.courseId),
						),
					),
				[],
			);
		}),
	quizSubmit: getRolesProcedure(["student"])
		.input(z.object({ courseId: z.string(), answers: quizSubmitZod }))
		.handler(async ({ context, input }) => {
			const course = await tryAPI(
				"db-core-course-quiz-submit-course",
				db.query.course.findFirst({
					where: { id: input.courseId },
					columns: { quiz: true },
				}),
			);
			if (!course) throw getError("NOT_FOUND", "Course not found");

			const enrollment = await getStudentEnrollment(
				context.user.id,
				input.courseId,
			);
			if (!enrollment) throw getError("FORBIDDEN", "Course not assigned");
			if (isEnrollmentExpired(enrollment)) return { success: false };

			const state = await getCourseState(context.user.id, input.courseId);
			if (!state?.modulesDone) {
				throw getError("FORBIDDEN", "Finish every module first");
			}

			const questions = course.quiz ?? [];
			const incomingIds = new Set(input.answers.map((item) => item.questionId));
			if (
				questions.length === 0 ||
				input.answers.length !== questions.length ||
				incomingIds.size !== input.answers.length ||
				questions.some((question) => !incomingIds.has(question.id))
			) {
				throw getError(
					"BAD_REQUEST",
					"Answers must include every question exactly once",
				);
			}

			const correctKeys: string[] = [];

			for (const item of input.answers) {
				const question = questions.find((row) => row.id === item.questionId);
				if (!question) {
					throw getError("BAD_REQUEST", `Unknown question ${item.questionId}`);
				}

				const answer = anwserZod.parse({
					id: crypto.randomUUID(),
					questionId: item.questionId,
					type: question.type,
					anwser: item.anwser,
				});
				const status = getAutoAnswerStatus(question, answer);

				const existing = await tryAPI(
					"db-core-course-quiz-submit-find",
					db
						.select({
							id: schema.courseAnwser.id,
							status: schema.courseAnwser.status,
						})
						.from(schema.courseAnwser)
						.where(
							and(
								eq(schema.courseAnwser.studentId, context.user.id),
								eq(schema.courseAnwser.courseId, input.courseId),
								sql`${schema.courseAnwser.answer}->>'questionId' = ${item.questionId}`,
							),
						)
						.limit(1),
					[],
				);

				const match = existing?.[0];
				// A retake never undoes an answer that already passed.
				if (match?.status === "correct") continue;
				if (status === "correct") {
					correctKeys.push(`${input.courseId}:${item.questionId}`);
				}

				if (match) {
					await tryAPI(
						"db-core-course-quiz-submit-update",
						db
							.update(schema.courseAnwser)
							.set({ answer, status })
							.where(eq(schema.courseAnwser.id, match.id)),
					);
				} else {
					await tryAPI(
						"db-core-course-quiz-submit-insert",
						db.insert(schema.courseAnwser).values({
							studentId: context.user.id,
							courseId: input.courseId,
							status,
							answer,
						}),
					);
				}
			}

			await recordQuizSubmit(context.user.id);
			await awardPoints({
				studentId: context.user.id,
				action: "courseQuizCorrect",
				keys: correctKeys,
			});

			await updateStudentCourseCompletion(context.user.id, input.courseId);
			return { success: true };
		}),
	list: getRolesProcedure([
		"admin",
		"scheduler",
		"teacher",
		"enrollment_advisor",
		"qa_auditor",
		"financier",
	]).handler(async () => {
		const courses = await getAPI(
			"db-core-list-courses",
			db.query.course.findMany({ orderBy: { name: "asc" } }),
			[],
		);

		const courseIds = courses.map((course) => course.id);
		if (courseIds.length === 0) return [];

		const modules = await getAPI(
			"db-core-list-course-modules",
			db.query.module.findMany({
				where: { course: { in: courseIds } },
			}),
			[],
		);

		const moduleCountByCourse = new Map<string, number>();
		const moduleIds = modules.map((module) => module.id);
		for (const module of modules) {
			if (!module.course) continue;
			moduleCountByCourse.set(
				module.course,
				(moduleCountByCourse.get(module.course) ?? 0) + 1,
			);
		}

		const videoCountByCourse = new Map<string, number>();
		if (moduleIds.length > 0) {
			const rows = await getAPI(
				"db-core-list-course-video-counts",
				db
					.select({ module: schema.video.module, count: count() })
					.from(schema.video)
					.where(inArray(schema.video.module, moduleIds))
					.groupBy(schema.video.module),
				[],
			);
			const videoCountByModule = new Map(
				rows.map((row) => [row.module, row.count]),
			);
			for (const module of modules) {
				if (!module.course) continue;
				videoCountByCourse.set(
					module.course,
					(videoCountByCourse.get(module.course) ?? 0) +
						(videoCountByModule.get(module.id) ?? 0),
				);
			}
		}

		return courses.map((course) => ({
			...course,
			moduleCount: moduleCountByCourse.get(course.id) ?? 0,
			videoCount: videoCountByCourse.get(course.id) ?? 0,
		}));
	}),
	get: getRolesProcedure([
		"admin",
		"scheduler",
		"teacher",
		"enrollment_advisor",
		"qa_auditor",
		"financier",
	])
		.input(z.object({ id: z.string() }))
		.handler(async ({ input }) => {
			const course = await tryAPI(
				"db-core-get-course",
				db.query.course.findFirst({ where: { id: input.id } }),
			);
			if (!course) throw getError("NOT_FOUND", "Course not found");

			const [moduleTotal] = await getAPI(
				"db-core-get-course-module-count",
				db
					.select({ count: count() })
					.from(schema.module)
					.where(eq(schema.module.course, input.id)),
				[{ count: 0 }],
			);
			const [videoTotal] = await getAPI(
				"db-core-get-course-video-count",
				db
					.select({ count: count() })
					.from(schema.video)
					.where(eq(schema.video.course, input.id)),
				[{ count: 0 }],
			);
			const hasCertificate = await tryAPI(
				"aws-s3-head-course-certificate",
				hasCourseCertificate(input.id),
			);
			const certificateUrl = hasCertificate
				? await tryAPI(
						"aws-s3-sign-course-certificate",
						getCourseCertificateDownloadURL(input.id),
					)
				: null;

			return {
				...course,
				moduleCount: moduleTotal?.count ?? 0,
				videoCount: videoTotal?.count ?? 0,
				certificateUrl,
			};
		}),
	analytics: getRolesProcedure([
		"admin",
		"scheduler",
		"teacher",
		"enrollment_advisor",
		"qa_auditor",
		"financier",
	])
		.input(z.object({ id: z.string() }))
		.handler(async ({ input }) => {
			const course = await tryAPI(
				"db-core-course-analytics-course",
				db.query.course.findFirst({
					where: { id: input.id },
					columns: { id: true, modules: true, quiz: true },
				}),
			);
			if (!course) throw getError("NOT_FOUND", "Course not found");

			const enrollDateExpr = sql<string>`to_char(${schema.studentCourse.enrolledAt}, 'YYYY-MM-DD')`;
			const paidDateExpr = sql<string>`to_char(COALESCE(${schema.purchaseOrder.paidAt}, ${schema.purchaseOrder.createdAt}), 'YYYY-MM-DD')`;

			const [
				enrollmentRows,
				summaryRows,
				revenueRows,
				orderRows,
				rawModules,
				rawVideos,
				courseAnswerRows,
			] = await Promise.all([
				getAPI(
					"db-core-course-analytics-enrollments",
					db
						.select({
							date: enrollDateExpr,
							count: count(),
						})
						.from(schema.studentCourse)
						.where(eq(schema.studentCourse.courseId, input.id))
						.groupBy(enrollDateExpr)
						.orderBy(asc(enrollDateExpr)),
					[],
				),
				getAPI(
					"db-core-course-analytics-summary",
					db
						.select({
							total: count(),
							active: sql<number>`COUNT(*) FILTER (WHERE ${schema.studentCourse.expiresAt} IS NULL OR ${schema.studentCourse.expiresAt} > NOW())::int`,
							expired: sql<number>`COUNT(*) FILTER (WHERE ${schema.studentCourse.expiresAt} IS NOT NULL AND ${schema.studentCourse.expiresAt} <= NOW())::int`,
							completed: sql<number>`COUNT(*) FILTER (WHERE ${schema.studentCourse.completed})::int`,
							checkout: sql<number>`COUNT(*) FILTER (WHERE ${schema.studentCourse.orderId} IS NOT NULL)::int`,
							manual: sql<number>`COUNT(*) FILTER (WHERE ${schema.studentCourse.orderId} IS NULL)::int`,
						})
						.from(schema.studentCourse)
						.where(eq(schema.studentCourse.courseId, input.id)),
					[],
				),
				getAPI(
					"db-core-course-analytics-revenue",
					db
						.select({
							currency: schema.studentCourse.currency,
							billed: sql<number>`COALESCE(SUM(${schema.studentCourse.amount}), 0)::int`,
							remaining: sql<number>`COALESCE(SUM(${schema.studentCourse.remaining}), 0)::int`,
							collected: sql<number>`COALESCE(SUM(GREATEST(${schema.studentCourse.amount} - ${schema.studentCourse.remaining}, 0)), 0)::int`,
						})
						.from(schema.studentCourse)
						.where(eq(schema.studentCourse.courseId, input.id))
						.groupBy(schema.studentCourse.currency),
					[],
				),
				getAPI(
					"db-core-course-analytics-orders",
					db
						.select({
							status: schema.purchaseOrder.status,
							currency: schema.purchaseOrder.currency,
							discount: schema.purchaseOrder.discount,
							couponId: schema.purchaseOrder.couponId,
							items: schema.purchaseOrder.items,
							paidDate: paidDateExpr,
						})
						.from(schema.purchaseOrder)
						.where(
							sql`${schema.purchaseOrder.items} @> ${JSON.stringify([{ id: input.id, type: "course" }])}::jsonb`,
						),
					[],
				),
				getAPI(
					"db-core-course-analytics-modules",
					db.query.module.findMany({
						where: { course: input.id },
						columns: { id: true, name: true, videos: true, quiz: true },
					}),
					[],
				),
				getAPI(
					"db-core-course-analytics-videos",
					db.query.video.findMany({
						where: { course: input.id },
						columns: { id: true, name: true, module: true, duration: true },
					}),
					[],
				),
				getAPI(
					"db-core-course-analytics-course-answers",
					db
						.select({
							status: schema.courseAnwser.status,
							count: count(),
						})
						.from(schema.courseAnwser)
						.where(eq(schema.courseAnwser.courseId, input.id))
						.groupBy(schema.courseAnwser.status),
					[],
				),
			]);

			const orderedModules = orderModules(rawModules, course.modules ?? []);
			const moduleIds = orderedModules.map((mod) => mod.id);
			const videoIds = rawVideos.map((vid) => vid.id);
			const watchDateExpr = sql<string>`to_char(${schema.studentVideoWatch.watchedAt}, 'YYYY-MM-DD')`;

			const [
				moduleProgressRows,
				moduleAnswerRows,
				videoWatchRows,
				dailyWatchRows,
			] = await Promise.all([
				moduleIds.length === 0
					? []
					: getAPI(
							"db-core-course-analytics-module-progress",
							db
								.select({
									moduleId: schema.studentModuleProgress.moduleId,
									count: count(),
								})
								.from(schema.studentModuleProgress)
								.where(
									inArray(schema.studentModuleProgress.moduleId, moduleIds),
								)
								.groupBy(schema.studentModuleProgress.moduleId),
							[],
						),
				moduleIds.length === 0
					? []
					: getAPI(
							"db-core-course-analytics-module-answers",
							db
								.select({
									moduleId: schema.moduleAnwser.moduleId,
									status: schema.moduleAnwser.status,
									count: count(),
								})
								.from(schema.moduleAnwser)
								.where(inArray(schema.moduleAnwser.moduleId, moduleIds))
								.groupBy(
									schema.moduleAnwser.moduleId,
									schema.moduleAnwser.status,
								),
							[],
						),
				videoIds.length === 0
					? []
					: getAPI(
							"db-core-course-analytics-video-watches",
							db
								.select({
									videoId: schema.studentVideoWatch.videoId,
									avgProgress: sql<number>`ROUND(AVG(${schema.studentVideoWatch.progress}))::int`,
									completedCount: sql<number>`COUNT(*) FILTER (WHERE ${schema.studentVideoWatch.progress} >= 100)::int`,
									watchers: count(),
								})
								.from(schema.studentVideoWatch)
								.where(inArray(schema.studentVideoWatch.videoId, videoIds))
								.groupBy(schema.studentVideoWatch.videoId),
							[],
						),
				videoIds.length === 0
					? []
					: getAPI(
							"db-core-course-analytics-daily-watches",
							db
								.select({
									date: watchDateExpr,
									count: count(),
								})
								.from(schema.studentVideoWatch)
								.where(inArray(schema.studentVideoWatch.videoId, videoIds))
								.groupBy(watchDateExpr)
								.orderBy(asc(watchDateExpr)),
							[],
						),
			]);

			let runningTotal = 0;
			const enrollments = enrollmentRows.map((row) => {
				runningTotal += row.count;
				return {
					date: row.date,
					count: row.count,
					cumulative: runningTotal,
				};
			});

			const summary = summaryRows[0] ?? {
				total: 0,
				active: 0,
				expired: 0,
				completed: 0,
				checkout: 0,
				manual: 0,
			};

			const orderStatusMap = new Map<string, number>();
			const dailyPaidMap = new Map<
				string,
				{ orders: number; revenue: number }
			>();
			let couponOrders = 0;
			let complimentaryOrders = 0;

			for (const order of orderRows) {
				orderStatusMap.set(
					order.status,
					(orderStatusMap.get(order.status) ?? 0) + 1,
				);
				if (order.status !== "paid") continue;

				if (order.couponId) couponOrders += 1;
				const item = order.items.find(
					(entry) => entry.type === "course" && entry.id === input.id,
				);
				if (item?.complimentary) complimentaryOrders += 1;

				const current = dailyPaidMap.get(order.paidDate) ?? {
					orders: 0,
					revenue: 0,
				};
				dailyPaidMap.set(order.paidDate, {
					orders: current.orders + 1,
					revenue: current.revenue + (item?.amount ?? 0),
				});
			}

			const dailyPaidOrders = [...dailyPaidMap.entries()]
				.sort(([a], [b]) => a.localeCompare(b))
				.map(([date, stats]) => ({ date, ...stats }));

			const moduleProgressMap = new Map(
				moduleProgressRows.map((row) => [row.moduleId, row.count]),
			);
			const moduleFunnel = orderedModules.map((mod) => ({
				id: mod.id,
				name: mod.name,
				completed: moduleProgressMap.get(mod.id) ?? 0,
			}));

			const moduleRank = new Map(
				orderedModules.map((mod, index) => [mod.id, index]),
			);
			const videoRankByModule = new Map(
				orderedModules.map((mod) => [
					mod.id,
					new Map((mod.videos ?? []).map((id, index) => [id, index])),
				]),
			);
			const orderedVideos = [...rawVideos].sort((a, b) => {
				const modA = a.module
					? (moduleRank.get(a.module) ?? Number.MAX_SAFE_INTEGER)
					: Number.MAX_SAFE_INTEGER;
				const modB = b.module
					? (moduleRank.get(b.module) ?? Number.MAX_SAFE_INTEGER)
					: Number.MAX_SAFE_INTEGER;
				if (modA !== modB) return modA - modB;
				const vidRanks = a.module ? videoRankByModule.get(a.module) : undefined;
				return (
					(vidRanks?.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
					(vidRanks?.get(b.id) ?? Number.MAX_SAFE_INTEGER)
				);
			});

			const moduleNameMap = new Map(
				orderedModules.map((mod) => [mod.id, mod.name]),
			);
			const watchMap = new Map(videoWatchRows.map((row) => [row.videoId, row]));
			const videoCountByModule = new Map<string, number>();
			const videos = orderedVideos.map((vid) => {
				const stats = watchMap.get(vid.id);
				const modIndex = vid.module ? moduleRank.get(vid.module) : undefined;
				let position: string | null = null;
				if (vid.module && modIndex !== undefined) {
					const videoIndex = (videoCountByModule.get(vid.module) ?? 0) + 1;
					videoCountByModule.set(vid.module, videoIndex);
					position = `${modIndex + 1}.${videoIndex}`;
				}

				return {
					id: vid.id,
					position,
					name: vid.name,
					moduleName: vid.module
						? (moduleNameMap.get(vid.module) ?? null)
						: null,
					duration: vid.duration,
					watchers: stats?.watchers ?? 0,
					completedCount: stats?.completedCount ?? 0,
					avgProgress: stats?.avgProgress ?? 0,
				};
			});

			const moduleAnswerTotalsMap = new Map<string, number>();
			const moduleQuizByModMap = new Map<string, Record<string, number>>();
			for (const row of moduleAnswerRows) {
				moduleAnswerTotalsMap.set(
					row.status,
					(moduleAnswerTotalsMap.get(row.status) ?? 0) + row.count,
				);
				const entry = moduleQuizByModMap.get(row.moduleId) ?? {};
				entry[row.status] = (entry[row.status] ?? 0) + row.count;
				moduleQuizByModMap.set(row.moduleId, entry);
			}

			const moduleQuizzes = orderedModules
				.filter(
					(mod) =>
						(mod.quiz?.length ?? 0) > 0 || moduleQuizByModMap.has(mod.id),
				)
				.map((mod) => {
					const counts = moduleQuizByModMap.get(mod.id) ?? {};
					const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
					return {
						id: mod.id,
						name: mod.name,
						questions: mod.quiz?.length ?? 0,
						correct: counts.correct ?? 0,
						wrong: counts.wrong ?? 0,
						partiallyCorrect: counts.partially_correct ?? 0,
						retake: counts.retake ?? 0,
						pending: (counts.pending ?? 0) + (counts.answered ?? 0),
						total,
					};
				});

			return {
				summary,
				enrollments,
				revenueByCurrency: revenueRows,
				orders: {
					byStatus: [...orderStatusMap.entries()].map(([status, count]) => ({
						status,
						count,
					})),
					couponOrders,
					complimentaryOrders,
					dailyPaid: dailyPaidOrders,
				},
				moduleFunnel,
				videos,
				dailyWatches: dailyWatchRows,
				quiz: {
					courseQuestions: course.quiz?.length ?? 0,
					courseAnswers: courseAnswerRows,
					moduleAnswers: [...moduleAnswerTotalsMap.entries()].map(
						([status, count]) => ({ status, count }),
					),
					moduleQuizzes,
				},
			};
		}),
	certificateUploadUrl: getRolesProcedure(["admin"])
		.input(
			z.object({
				id: z.string(),
				contentType: CourseCertificateContentTypeZod,
			}),
		)
		.handler(async ({ input }) => {
			const course = await tryAPI(
				"db-core-get-course-for-certificate-upload",
				db.query.course.findFirst({
					where: { id: input.id },
					columns: { id: true },
				}),
			);
			if (!course) throw getError("NOT_FOUND", "Course not found");

			return {
				url: await tryAPI(
					"aws-s3-presign-course-certificate-upload",
					createCourseCertificateUploadURL({
						courseId: input.id,
						contentType: input.contentType,
					}),
				),
			};
		}),
	certificateDelete: getRolesProcedure(["admin"])
		.input(z.object({ id: z.string() }))
		.handler(async ({ input }) => {
			const course = await tryAPI(
				"db-core-get-course-for-certificate-delete",
				db.query.course.findFirst({
					where: { id: input.id },
					columns: { id: true },
				}),
			);
			if (!course) throw getError("NOT_FOUND", "Course not found");

			await tryAPI(
				"aws-s3-delete-course-certificate",
				deleteCourseCertificate(input.id),
			);

			return { deleted: true };
		}),
	create: getRolesProcedure(["admin"])
		.input(
			InsertCourseSchema.omit({
				id: true,
				createdAt: true,
				updatedAt: true,
				modules: true,
			}),
		)
		.handler(async ({ input }) => {
			return await tryAPI(
				"db-core-create-course",
				db
					.insert(schema.course)
					.values({ ...input, id: crypto.randomUUID() })
					.returning(),
			);
		}),
	update: getRolesProcedure(["admin"])
		.input(UpdateCourseSchema.required({ id: true }))
		.handler(async ({ input }) => {
			return await tryAPI(
				"db-core-update-course",
				db
					.update(schema.course)
					.set(input)
					.where(eq(schema.course.id, input.id))
					.returning(),
			);
		}),
	delete: getRolesProcedure(["admin"])
		.input(SelectCourseSchema.pick({ id: true }))
		.handler(async ({ input }) => {
			return await tryAPI(
				"db-core-delete-course",
				db.delete(schema.course).where(eq(schema.course.id, input.id)),
			);
		}),
};
