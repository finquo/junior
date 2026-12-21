import { and, desc, eq, sql } from "drizzle-orm";
import z from "zod";
import {
	getAPI,
	getError,
	getRolesProcedure,
	publicProcedure,
	tryAPI,
} from "@/api/procedure";
import {
	awardPoints,
	recordQuizSubmit,
} from "@/api/routers/student-gamification";
import { anwserZod, type Quiz, quizSubmitZod, quizZod } from "@/config/quiz";
import { schema } from "@/db";
import { db } from "@/services";
import { MapRole } from "@/utils/role";
import { getAutoAnswerStatus } from "./module";

// Demo sandbox for chat testing. Remove this branch before deploying.
const DEMO_ID = "demo";

export const DEMO_QUIZ: Quiz[] = [
	{
		id: "demo-options",
		question: "Which of these is a prime number?",
		type: "options",
		options: ["4", "6", "7", "9"],
		anwser: "7",
	},
	{
		id: "demo-choices",
		question: "Select all even numbers.",
		type: "choices",
		choices: ["2", "3", "4", "5"],
		anwser: ["2", "4"],
	},
	{
		id: "demo-text",
		question: "What is the capital of India?",
		type: "text",
		anwser: "New Delhi",
	},
];

export const quizRouter = {
	get: publicProcedure
		.input(
			z.object({
				lessonId: z.string(),
				quizIds: z.array(z.string()).min(1),
			}),
		)
		.handler(async ({ input }) => {
			if (input.lessonId === DEMO_ID)
				return DEMO_QUIZ.filter((question) =>
					input.quizIds.includes(question.id),
				).map(({ anwser: _anwser, ...question }) => question);

			const lesson = await tryAPI(
				"db-core-quiz-lesson",
				db.query.lesson.findFirst({
					where: { id: input.lessonId },
					columns: { quiz: true },
				}),
			);
			if (!lesson) throw getError("NOT_FOUND", "Lesson not found");

			return (lesson.quiz ?? [])
				.filter((question) => input.quizIds.includes(question.id))
				.map(({ anwser: _anwser, ...question }) => question);
		}),
	answers: getRolesProcedure(["student", "teacher", "admin", "scheduler"])
		.input(z.object({ slotId: z.string() }))
		.handler(async ({ input, context }) => {
			const slot = await tryAPI(
				"db-core-quiz-answers-slot",
				db.query.slot.findFirst({
					where: { id: input.slotId },
					columns: { studentId: true, teacherId: true, lessonId: true },
				}),
			);
			const isMine =
				context.user.id === slot?.studentId ||
				context.user.id === slot?.teacherId;

			if (!slot || !isMine)
				throw getError("FORBIDDEN", "You cannot view these answers");

			return await getAPI(
				"db-core-quiz-answers",
				db
					.select()
					.from(schema.lessonAnwser)
					.where(
						and(
							eq(schema.lessonAnwser.studentId, slot.studentId),
							eq(schema.lessonAnwser.lessonId, slot.lessonId),
						),
					)
					.orderBy(schema.lessonAnwser.createdAt),
				[],
			);
		}),
	submit: getRolesProcedure(["student"])
		.input(
			z.object({
				slotId: z.string(),
				lessonId: z.string(),
				answers: quizSubmitZod,
			}),
		)
		.handler(async ({ input, context }) => {
			const slot = await tryAPI(
				"db-core-quiz-submit-slot",
				db.query.slot.findFirst({
					where: { id: input.slotId },
					columns: { studentId: true, lessonId: true },
				}),
			);
			if (
				!slot ||
				slot.studentId !== context.user.id ||
				slot.lessonId !== input.lessonId
			)
				throw getError("FORBIDDEN", "You cannot answer this quiz");

			const lesson = await tryAPI(
				"db-core-quiz-submit-lesson",
				db.query.lesson.findFirst({
					where: { id: input.lessonId },
					columns: { quiz: true },
				}),
			);
			const questions = lesson?.quiz ?? [];
			const correctQuestionIds: string[] = [];

			for (const item of input.answers) {
				const question = questions.find((q) => q.id === item.questionId);
				if (!question)
					throw getError("BAD_REQUEST", `Unknown question ${item.questionId}`);

				const answer = anwserZod.parse({
					id: crypto.randomUUID(),
					questionId: item.questionId,
					type: question.type,
					anwser: item.anwser,
				});

				// options/choices are graded here; text stays "answered" for staff.
				const status = getAutoAnswerStatus(question, answer);

				const existing = await tryAPI(
					"db-core-quiz-submit-find",
					db
						.select({ id: schema.lessonAnwser.id })
						.from(schema.lessonAnwser)
						.where(
							and(
								eq(schema.lessonAnwser.studentId, context.user.id),
								eq(schema.lessonAnwser.lessonId, input.lessonId),
								sql`${schema.lessonAnwser.answer}->>'questionId' = ${item.questionId}`,
							),
						)
						.limit(1),
					[],
				);

				const match = existing?.[0];

				if (match) {
					await tryAPI(
						"db-core-quiz-submit-update",
						db
							.update(schema.lessonAnwser)
							.set({ answer, status })
							.where(eq(schema.lessonAnwser.id, match.id)),
					);
				} else {
					await tryAPI(
						"db-core-quiz-submit-insert",
						db.insert(schema.lessonAnwser).values({
							studentId: context.user.id,
							lessonId: input.lessonId,
							status,
							answer,
						}),
					);
				}
				if (status === "correct") correctQuestionIds.push(item.questionId);
			}

			if (input.answers.length > 0) {
				await recordQuizSubmit(context.user.id);
			}
			if (correctQuestionIds.length > 0) {
				await awardPoints({
					studentId: context.user.id,
					action: "lessonQuizCorrect",
					keys: correctQuestionIds.map((qId) => `${input.lessonId}:${qId}`),
				});
			}
		}),
	reviewAnswers: getRolesProcedure(["admin", "scheduler"]).handler(
		async ({ context }) => {
			return await getAPI(
				"db-core-quiz-answer-review-list",
				db
					.select({
						id: schema.lessonAnwser.id,
						studentId: schema.lessonAnwser.studentId,
						studentName: schema.user.name,
						lessonId: schema.lessonAnwser.lessonId,
						lessonName: schema.lesson.name,
						programId: schema.lesson.program,
						programName: schema.program.name,
						status: schema.lessonAnwser.status,
						answer: schema.lessonAnwser.answer,
						createdAt: schema.lessonAnwser.createdAt,
						updatedAt: schema.lessonAnwser.updatedAt,
						quiz: schema.lesson.quiz,
					})
					.from(schema.lessonAnwser)
					.innerJoin(
						schema.student,
						eq(schema.lessonAnwser.studentId, schema.student.id),
					)
					.innerJoin(schema.user, eq(schema.student.id, schema.user.id))
					.innerJoin(
						schema.lesson,
						eq(schema.lessonAnwser.lessonId, schema.lesson.id),
					)
					.leftJoin(
						schema.program,
						eq(schema.lesson.program, schema.program.id),
					)
					.where(
						MapRole(context.role, {
							admin: undefined,
							scheduler: eq(schema.student.supervisorId, context.user.id),
						}),
					)
					.orderBy(desc(schema.lessonAnwser.updatedAt)),
				[],
			);
		},
	),
	studentAnswers: getRolesProcedure(["teacher", "scheduler", "admin"])
		.input(z.object({ studentId: z.string() }))
		.handler(async ({ input }) => {
			return await getAPI(
				"db-core-quiz-student-answers",
				db
					.select({
						id: schema.lessonAnwser.id,
						status: schema.lessonAnwser.status,
						answer: schema.lessonAnwser.answer,
						createdAt: schema.lessonAnwser.createdAt,
						updatedAt: schema.lessonAnwser.updatedAt,
						lessonId: schema.lesson.id,
						lessonName: schema.lesson.name,
						quiz: schema.lesson.quiz,
					})
					.from(schema.lessonAnwser)
					.innerJoin(
						schema.lesson,
						eq(schema.lessonAnwser.lessonId, schema.lesson.id),
					)
					.where(eq(schema.lessonAnwser.studentId, input.studentId))
					.orderBy(schema.lessonAnwser.createdAt),
				[],
			);
		}),
	grade: getRolesProcedure(["teacher", "scheduler", "admin"])
		.input(
			z.object({
				studentId: z.string(),
				lessonId: z.string(),
				answerId: z.string(),
				status: z.enum(["correct", "partially_correct", "wrong"]),
			}),
		)
		.handler(async ({ input }) => {
			const updated = await tryAPI(
				"db-core-quiz-grade-update",
				db
					.update(schema.lessonAnwser)
					.set({ status: input.status })
					.where(
						and(
							eq(schema.lessonAnwser.id, input.answerId),
							eq(schema.lessonAnwser.studentId, input.studentId),
							eq(schema.lessonAnwser.lessonId, input.lessonId),
						),
					)
					.returning({ answer: schema.lessonAnwser.answer }),
			);
			const questionId = updated?.[0]?.answer?.questionId;
			if (input.status === "correct" && questionId) {
				await awardPoints({
					studentId: input.studentId,
					action: "lessonQuizCorrect",
					keys: [`${input.lessonId}:${questionId}`],
				});
			}
		}),
	retake: getRolesProcedure(["teacher", "scheduler", "admin"])
		.input(
			z.object({
				studentId: z.string(),
				lessonId: z.string(),
				questionIds: z.array(z.string()).min(1),
			}),
		)
		.handler(async ({ input }) => {
			for (const questionId of input.questionIds) {
				await tryAPI(
					"db-core-quiz-retake-update",
					db
						.update(schema.lessonAnwser)
						.set({ status: "retake" })
						.where(
							and(
								eq(schema.lessonAnwser.studentId, input.studentId),
								eq(schema.lessonAnwser.lessonId, input.lessonId),
								sql`${schema.lessonAnwser.answer}->>'questionId' = ${questionId}`,
							),
						),
				);
			}
		}),
	create: getRolesProcedure(["admin", "scheduler"])
		.input(
			z.object({
				id: z.string(),
				quiz: quizZod,
			}),
		)
		.handler(async ({ input }) => {
			const lesson = await tryAPI(
				"db-core-get-lesson-quiz",
				db.query.lesson.findFirst({
					where: { id: input.id },
					columns: { quiz: true },
				}),
			);

			if (!lesson) return null;

			return await tryAPI(
				"db-core-append-lesson-quiz",
				db
					.update(schema.lesson)
					.set({
						quiz: [...(lesson.quiz ?? []), input.quiz],
					})
					.where(eq(schema.lesson.id, input.id))
					.returning(),
			);
		}),
	update: getRolesProcedure(["admin", "scheduler"])
		.input(
			z.object({
				id: z.string(),
				quiz: quizZod,
			}),
		)
		.handler(async ({ input }) => {
			const lesson = await tryAPI(
				"db-core-get-lesson-quiz",
				db.query.lesson.findFirst({
					where: { id: input.id },
					columns: { quiz: true },
				}),
			);

			if (!lesson) return null;

			return await tryAPI(
				"db-core-update-lesson-quiz",
				db
					.update(schema.lesson)
					.set({
						quiz: (lesson.quiz ?? []).map((question) =>
							question.id === input.quiz.id ? input.quiz : question,
						),
					})
					.where(eq(schema.lesson.id, input.id))
					.returning(),
			);
		}),
	delete: getRolesProcedure(["admin", "scheduler"])
		.input(
			z.object({
				id: z.string(),
				quizId: z.string(),
			}),
		)
		.handler(async ({ input }) => {
			const lesson = await tryAPI(
				"db-core-get-lesson-quiz",
				db.query.lesson.findFirst({
					where: { id: input.id },
					columns: { quiz: true },
				}),
			);

			if (!lesson) return null;

			return await tryAPI(
				"db-core-delete-lesson-quiz",
				db
					.update(schema.lesson)
					.set({
						quiz: (lesson.quiz ?? []).filter(
							(question) => question.id !== input.quizId,
						),
					})
					.where(eq(schema.lesson.id, input.id))
					.returning(),
			);
		}),
	reorder: getRolesProcedure(["admin", "scheduler"])
		.input(z.object({ id: z.string(), quizIds: z.string().array() }))
		.handler(async ({ input }) => {
			const lesson = await tryAPI(
				"db-core-get-lesson-quiz",
				db.query.lesson.findFirst({
					where: { id: input.id },
					columns: { quiz: true },
				}),
			);
			if (!lesson) throw getError("NOT_FOUND", "Lesson not found");

			const quiz = lesson.quiz ?? [];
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
				"db-core-reorder-lesson-quiz",
				db
					.update(schema.lesson)
					.set({ quiz: ordered })
					.where(eq(schema.lesson.id, input.id))
					.returning(),
			);
		}),
};
