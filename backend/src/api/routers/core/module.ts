import { and, count, desc, eq, inArray, sql } from "drizzle-orm";
import z from "zod";
import { getAPI, getError, getRolesProcedure, tryAPI } from "@/api/procedure";
import {
	type Anwser,
	anwserZod,
	type Quiz,
	quizSubmitZod,
	quizZod,
} from "@/config/quiz";
import { schema } from "@/db";
import {
	InsertModuleSchema,
	SelectModuleSchema,
	UpdateModuleSchema,
} from "@/db/zod";
import { db } from "@/services";
import { MapRole } from "@/utils/role";
import {
	getCourseState,
	getStudentEnrollment,
	isEnrollmentExpired,
	updateStudentCourseCompletion,
} from "../student-course";
import { awardPoints, recordQuizSubmit } from "../student-gamification";

const readRoles = [
	"admin",
	"scheduler",
	"teacher",
	"enrollment_advisor",
	"qa_auditor",
	"financier",
] as const;

const writeRoles = ["admin", "scheduler"] as const;

/**
 * Order modules using the parent course's `modules` array.
 * Modules missing from the array keep their relative position at the end.
 */
export function orderModules<T extends { id: string }>(
	modules: T[],
	order: string[],
) {
	const position = new Map(order.map((id, index) => [id, index]));
	return [...modules].sort(
		(a, b) =>
			(position.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
			(position.get(b.id) ?? Number.MAX_SAFE_INTEGER),
	);
}

export function getAutoAnswerStatus(question: Quiz, answer: Anwser) {
	if (question.type === "text") return "answered" as const;
	if (question.type === "options") {
		return answer.type === "options" && answer.anwser === question.anwser
			? ("correct" as const)
			: ("wrong" as const);
	}

	const submitted = answer.type === "choices" ? [...answer.anwser].sort() : [];
	const expected = [...question.anwser].sort();
	return submitted.length === expected.length &&
		submitted.every((choice, index) => choice === expected[index])
		? ("correct" as const)
		: ("wrong" as const);
}

async function withVideoCount<T extends { id: string }>(
	modules: T[],
): Promise<(T & { videoCount: number })[]> {
	if (modules.length === 0) {
		return modules.map((module) => ({ ...module, videoCount: 0 }));
	}

	const counts = await getAPI(
		"db-core-list-module-video-counts",
		db
			.select({ module: schema.video.module, count: count() })
			.from(schema.video)
			.where(
				inArray(
					schema.video.module,
					modules.map((module) => module.id),
				),
			)
			.groupBy(schema.video.module),
		[],
	);
	const countByModule = new Map(counts.map((row) => [row.module, row.count]));

	return modules.map((module) => ({
		...module,
		videoCount: countByModule.get(module.id) ?? 0,
	}));
}

async function saveModuleQuestionAnswer({
	studentId,
	moduleId,
	question,
	anwser,
}: {
	studentId: string;
	moduleId: string;
	question: Quiz;
	anwser: string | string[];
}) {
	const answer = anwserZod.parse({
		id: crypto.randomUUID(),
		questionId: question.id,
		type: question.type,
		anwser,
	});
	const status = getAutoAnswerStatus(question, answer);

	const existing = await tryAPI(
		"db-core-module-quiz-submit-find",
		db
			.select({
				id: schema.moduleAnwser.id,
				status: schema.moduleAnwser.status,
			})
			.from(schema.moduleAnwser)
			.where(
				and(
					eq(schema.moduleAnwser.studentId, studentId),
					eq(schema.moduleAnwser.moduleId, moduleId),
					sql`${schema.moduleAnwser.answer}->>'questionId' = ${question.id}`,
				),
			)
			.limit(1),
		[],
	);

	const match = existing?.[0];
	// A retake never undoes an answer that already passed.
	if (match?.status === "correct") {
		return { status: "correct" as const, awardedKey: null };
	}

	if (match) {
		await tryAPI(
			"db-core-module-quiz-submit-update",
			db
				.update(schema.moduleAnwser)
				.set({ answer, status })
				.where(eq(schema.moduleAnwser.id, match.id)),
		);
	} else {
		await tryAPI(
			"db-core-module-quiz-submit-insert",
			db.insert(schema.moduleAnwser).values({
				studentId,
				moduleId,
				status,
				answer,
			}),
		);
	}

	return {
		status,
		awardedKey: status === "correct" ? `${moduleId}:${question.id}` : null,
	};
}

export const moduleRouter = {
	list: getRolesProcedure([...readRoles])
		.input(z.object({ course: z.string() }))
		.handler(async ({ input }) => {
			const course = await tryAPI(
				"db-core-list-course-modules-get-course",
				db.query.course.findFirst({ where: { id: input.course } }),
			);
			if (!course) throw getError("NOT_FOUND", "Course not found");

			const modules = await getAPI(
				"db-core-list-course-modules",
				db.query.module.findMany({ where: { course: input.course } }),
				[],
			);

			return await withVideoCount(orderModules(modules, course.modules ?? []));
		}),
	listAll: getRolesProcedure([...readRoles]).handler(async () => {
		const modules = await getAPI(
			"db-core-list-all-modules",
			db.query.module.findMany({
				orderBy: { name: "asc" },
				with: { courseInfo: true },
			}),
			[],
		);

		const withCounts = await withVideoCount(modules);
		return withCounts.map((module) => ({
			...module,
			courseName: module.courseInfo?.name ?? "Unknown course",
		}));
	}),
	get: getRolesProcedure([...readRoles])
		.input(z.object({ id: z.string() }))
		.handler(async ({ input }) => {
			const module = await tryAPI(
				"db-core-get-module",
				db.query.module.findFirst({
					where: { id: input.id },
					with: { courseInfo: true },
				}),
			);
			if (!module) throw getError("NOT_FOUND", "Module not found");

			const [withCount] = await withVideoCount([module]);
			if (!withCount)
				throw getError(
					"INTERNAL_SERVER_ERROR",
					"Failed to count module videos",
				);

			return {
				...withCount,
				courseName: module.courseInfo?.name ?? "Unknown course",
			};
		}),
	create: getRolesProcedure([...writeRoles])
		.input(
			InsertModuleSchema.omit({
				id: true,
				createdAt: true,
				updatedAt: true,
				videos: true,
			}).required({ course: true }),
		)
		.handler(async ({ input }) => {
			return await tryAPI(
				"db-core-create-module",
				db.transaction(async (tx) => {
					const course = await tx.query.course.findFirst({
						where: { id: input.course },
					});
					if (!course) throw getError("NOT_FOUND", "Course not found");

					const [created] = await tx
						.insert(schema.module)
						.values({ ...input, id: crypto.randomUUID() })
						.returning();
					if (!created)
						throw getError("INTERNAL_SERVER_ERROR", "Failed to create module");

					await tx
						.update(schema.course)
						.set({ modules: [...(course.modules ?? []), created.id] })
						.where(eq(schema.course.id, input.course));

					return created;
				}),
			);
		}),
	update: getRolesProcedure([...writeRoles])
		.input(UpdateModuleSchema.required({ id: true }))
		.handler(async ({ input }) => {
			return await tryAPI(
				"db-core-update-module",
				db
					.update(schema.module)
					.set(input)
					.where(eq(schema.module.id, input.id))
					.returning(),
			);
		}),
	delete: getRolesProcedure([...writeRoles])
		.input(SelectModuleSchema.pick({ id: true }))
		.handler(async ({ input }) => {
			return await tryAPI(
				"db-core-delete-module",
				db.transaction(async (tx) => {
					const module = await tx.query.module.findFirst({
						where: { id: input.id },
					});
					if (!module) throw getError("NOT_FOUND", "Module not found");

					await tx.delete(schema.module).where(eq(schema.module.id, input.id));

					if (module.course) {
						const course = await tx.query.course.findFirst({
							where: { id: module.course },
						});
						if (course) {
							await tx
								.update(schema.course)
								.set({
									modules: (course.modules ?? []).filter(
										(moduleId) => moduleId !== input.id,
									),
								})
								.where(eq(schema.course.id, module.course));
						}
					}

					return module;
				}),
			);
		}),
	reorder: getRolesProcedure([...writeRoles])
		.input(z.object({ course: z.string(), modules: z.string().array() }))
		.handler(async ({ input }) => {
			return await tryAPI(
				"db-core-reorder-modules",
				db.transaction(async (tx) => {
					const course = await tx.query.course.findFirst({
						where: { id: input.course },
					});
					if (!course) throw getError("NOT_FOUND", "Course not found");

					const modules = await tx.query.module.findMany({
						where: { course: input.course },
					});
					const currentIds = new Set(modules.map((module) => module.id));
					const nextIds = new Set(input.modules);
					if (
						input.modules.length !== currentIds.size ||
						nextIds.size !== input.modules.length ||
						[...currentIds].some((id) => !nextIds.has(id))
					) {
						throw getError(
							"INPUT_VALIDATION_FAILED",
							"Module order must include every module exactly once",
						);
					}

					const [updated] = await tx
						.update(schema.course)
						.set({ modules: input.modules })
						.where(eq(schema.course.id, input.course))
						.returning();
					return updated;
				}),
			);
		}),
	quizCreate: getRolesProcedure([...writeRoles])
		.input(
			z.object({
				moduleId: z.string(),
				quiz: quizZod,
			}),
		)
		.handler(async ({ input }) => {
			const module = await tryAPI(
				"db-core-get-module-quiz",
				db.query.module.findFirst({
					where: { id: input.moduleId },
					columns: { quiz: true },
				}),
			);
			if (!module) throw getError("NOT_FOUND", "Module not found");

			return await tryAPI(
				"db-core-append-module-quiz",
				db
					.update(schema.module)
					.set({
						quiz: [...(module.quiz ?? []), input.quiz],
					})
					.where(eq(schema.module.id, input.moduleId))
					.returning(),
			);
		}),
	quizUpdate: getRolesProcedure([...writeRoles])
		.input(
			z.object({
				moduleId: z.string(),
				quiz: quizZod,
			}),
		)
		.handler(async ({ input }) => {
			const module = await tryAPI(
				"db-core-get-module-quiz",
				db.query.module.findFirst({
					where: { id: input.moduleId },
					columns: { quiz: true },
				}),
			);
			if (!module) throw getError("NOT_FOUND", "Module not found");

			return await tryAPI(
				"db-core-update-module-quiz",
				db
					.update(schema.module)
					.set({
						quiz: (module.quiz ?? []).map((question) =>
							question.id === input.quiz.id ? input.quiz : question,
						),
					})
					.where(eq(schema.module.id, input.moduleId))
					.returning(),
			);
		}),
	quizDelete: getRolesProcedure([...writeRoles])
		.input(
			z.object({
				moduleId: z.string(),
				quizId: z.string(),
			}),
		)
		.handler(async ({ input }) => {
			const module = await tryAPI(
				"db-core-get-module-quiz",
				db.query.module.findFirst({
					where: { id: input.moduleId },
					columns: { quiz: true },
				}),
			);
			if (!module) throw getError("NOT_FOUND", "Module not found");

			return await tryAPI(
				"db-core-delete-module-quiz",
				db
					.update(schema.module)
					.set({
						quiz: (module.quiz ?? []).filter(
							(question) => question.id !== input.quizId,
						),
					})
					.where(eq(schema.module.id, input.moduleId))
					.returning(),
			);
		}),
	quizReorder: getRolesProcedure([...writeRoles])
		.input(z.object({ moduleId: z.string(), quizIds: z.string().array() }))
		.handler(async ({ input }) => {
			const module = await tryAPI(
				"db-core-get-module-quiz",
				db.query.module.findFirst({
					where: { id: input.moduleId },
					columns: { quiz: true },
				}),
			);
			if (!module) throw getError("NOT_FOUND", "Module not found");

			const quiz = module.quiz ?? [];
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
				"db-core-reorder-module-quiz",
				db
					.update(schema.module)
					.set({ quiz: ordered })
					.where(eq(schema.module.id, input.moduleId))
					.returning(),
			);
		}),
	reviewAnswers: getRolesProcedure(["admin", "scheduler"]).handler(
		async ({ context }) => {
			return await getAPI(
				"db-core-module-answer-review-list",
				db
					.select({
						id: schema.moduleAnwser.id,
						studentId: schema.moduleAnwser.studentId,
						studentName: schema.user.name,
						moduleId: schema.moduleAnwser.moduleId,
						moduleName: schema.module.name,
						courseName: schema.course.name,
						status: schema.moduleAnwser.status,
						answer: schema.moduleAnwser.answer,
						createdAt: schema.moduleAnwser.createdAt,
						updatedAt: schema.moduleAnwser.updatedAt,
						quiz: schema.module.quiz,
					})
					.from(schema.moduleAnwser)
					.innerJoin(
						schema.student,
						eq(schema.moduleAnwser.studentId, schema.student.id),
					)
					.innerJoin(schema.user, eq(schema.student.id, schema.user.id))
					.innerJoin(
						schema.module,
						eq(schema.moduleAnwser.moduleId, schema.module.id),
					)
					.leftJoin(schema.course, eq(schema.module.course, schema.course.id))
					.where(
						MapRole(context.role, {
							admin: undefined,
							scheduler: eq(schema.student.supervisorId, context.user.id),
						}),
					)
					.orderBy(desc(schema.moduleAnwser.updatedAt)),
				[],
			);
		},
	),
	gradeAnswer: getRolesProcedure(["admin", "scheduler"])
		.input(
			z.object({
				id: z.string(),
				status: z.enum(["correct", "wrong"]),
			}),
		)
		.handler(async ({ context, input }) => {
			const targets = await getAPI(
				"db-core-module-answer-grade-target",
				db
					.select({
						id: schema.moduleAnwser.id,
						studentId: schema.moduleAnwser.studentId,
						moduleId: schema.moduleAnwser.moduleId,
						status: schema.moduleAnwser.status,
						questionId: sql<string>`${schema.moduleAnwser.answer}->>'questionId'`,
						courseId: schema.module.course,
					})
					.from(schema.moduleAnwser)
					.innerJoin(
						schema.student,
						eq(schema.moduleAnwser.studentId, schema.student.id),
					)
					.innerJoin(
						schema.module,
						eq(schema.moduleAnwser.moduleId, schema.module.id),
					)
					.where(
						and(
							eq(schema.moduleAnwser.id, input.id),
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
			if (!target) throw getError("NOT_FOUND", "Module answer not found");

			await tryAPI(
				"db-core-module-answer-grade-update",
				db
					.update(schema.moduleAnwser)
					.set({ status: input.status })
					.where(eq(schema.moduleAnwser.id, input.id)),
			);

			if (input.status === "correct" && target.status !== "correct") {
				await awardPoints({
					studentId: target.studentId,
					action: "quizCorrect",
					keys: [`${target.moduleId}:${target.questionId}`],
				});
			}

			if (target.courseId) {
				await updateStudentCourseCompletion(target.studentId, target.courseId, {
					revoke: input.status !== "correct",
				});
			}
			return { success: true };
		}),
	quizAnswers: getRolesProcedure(["student"])
		.input(z.object({ moduleId: z.string() }))
		.handler(async ({ context, input }) => {
			const module = await tryAPI(
				"db-core-module-quiz-answers-module",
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
				"db-core-module-quiz-answers",
				db
					.select({
						questionId: sql<string>`${schema.moduleAnwser.answer}->>'questionId'`,
						status: schema.moduleAnwser.status,
						answer: schema.moduleAnwser.answer,
					})
					.from(schema.moduleAnwser)
					.where(
						and(
							eq(schema.moduleAnwser.studentId, context.user.id),
							eq(schema.moduleAnwser.moduleId, input.moduleId),
						),
					),
				[],
			);
		}),
	quizSubmit: getRolesProcedure(["student"])
		.input(z.object({ moduleId: z.string(), answers: quizSubmitZod }))
		.handler(async ({ context, input }) => {
			const module = await tryAPI(
				"db-core-module-quiz-submit-module",
				db.query.module.findFirst({
					where: { id: input.moduleId },
					columns: { course: true, quiz: true },
				}),
			);
			if (!module) throw getError("NOT_FOUND", "Module not found");

			const enrollment = await getStudentEnrollment(
				context.user.id,
				module.course,
			);
			if (!enrollment) throw getError("FORBIDDEN", "Course not assigned");
			if (isEnrollmentExpired(enrollment)) return { success: false };

			const state = await getCourseState(context.user.id, module.course);
			const current = state?.modules.find(
				(item) => item.module.id === input.moduleId,
			);
			if (!current || current.locked || current.videosLeft > 0) {
				throw getError("FORBIDDEN", "Finish this module's videos first");
			}

			const questions = module.quiz ?? [];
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

				const result = await saveModuleQuestionAnswer({
					studentId: context.user.id,
					moduleId: input.moduleId,
					question,
					anwser: item.anwser,
				});
				if (result.awardedKey) {
					correctKeys.push(result.awardedKey);
				}
			}

			await recordQuizSubmit(context.user.id);
			await awardPoints({
				studentId: context.user.id,
				action: "quizCorrect",
				keys: correctKeys,
			});

			if (module.course) {
				await updateStudentCourseCompletion(context.user.id, module.course);
			}
			return { success: true };
		}),
	quizAnswer: getRolesProcedure(["student"])
		.input(
			z.object({
				moduleId: z.string(),
				questionId: z.string(),
				anwser: z.union([z.string(), z.array(z.string())]),
			}),
		)
		.handler(async ({ context, input }) => {
			const module = await tryAPI(
				"db-core-module-quiz-answer-module",
				db.query.module.findFirst({
					where: { id: input.moduleId },
					columns: { course: true, quiz: true },
				}),
			);
			if (!module) throw getError("NOT_FOUND", "Module not found");

			const enrollment = await getStudentEnrollment(
				context.user.id,
				module.course,
			);
			if (!enrollment) throw getError("FORBIDDEN", "Course not assigned");
			if (isEnrollmentExpired(enrollment)) {
				throw getError("FORBIDDEN", "Course enrollment has expired");
			}

			const state = await getCourseState(context.user.id, module.course);
			const current = state?.modules.find(
				(item) => item.module.id === input.moduleId,
			);
			if (!current || current.locked || current.videosLeft > 0) {
				throw getError("FORBIDDEN", "Finish this module's videos first");
			}

			const question = (module.quiz ?? []).find(
				(row) => row.id === input.questionId,
			);
			if (!question) {
				throw getError("BAD_REQUEST", `Unknown question ${input.questionId}`);
			}

			const result = await saveModuleQuestionAnswer({
				studentId: context.user.id,
				moduleId: input.moduleId,
				question,
				anwser: input.anwser,
			});

			await recordQuizSubmit(context.user.id);
			if (result.awardedKey) {
				await awardPoints({
					studentId: context.user.id,
					action: "quizCorrect",
					keys: [result.awardedKey],
				});
			}

			if (module.course) {
				await updateStudentCourseCompletion(context.user.id, module.course);
			}
			return { status: result.status };
		}),
};
