import { desc, eq, sql } from "drizzle-orm";
import z from "zod";
import { getAPI, getError, getRolesProcedure, tryAPI } from "@/api/procedure";
import { schema } from "@/db";
import { ArrayAppend } from "@/db/utils";
import {
	InsertLessonSchema,
	SelectLessonSchema,
	UpdateLessonSchema,
} from "@/db/zod";
import {
	createLessonFileUploadURL,
	deleteLessonFile,
	getLessonFileURLs,
	listLessonFiles,
} from "@/media/lesson/bucket";
import {
	getLessonFileTypes,
	LESSON_FILES,
	type LessonFileKind,
	LessonFileKindZod,
} from "@/media/lesson/config";
import { db } from "@/services";
import { DEMO_QUIZ } from "./quiz";

// Demo sandbox for chat testing. Remove this branch before deploying.
const DEMO_ID = "demo";

export const lessonRouter = {
	list: getRolesProcedure([
		"admin",
		"teacher",
		"scheduler",
		"qa_auditor",
	]).handler(() =>
		getAPI(
			"db-core-get-lessons-query",
			db.query.lesson.findMany({
				orderBy: {
					createdAt: "desc",
				},
			}),
			[],
		),
	),
	get: getRolesProcedure([
		"admin",
		"teacher",
		"scheduler",
		"student",
		"qa_auditor",
	])
		.input(SelectLessonSchema.pick({ id: true }))
		.handler(async ({ input }) => {
			if (input.id === DEMO_ID)
				return {
					id: DEMO_ID,
					name: "Demo Lesson",
					description: "Demo lesson for chat testing.",
					language: "en-IN",
					program: null,
					programInfo: null,
					quiz: DEMO_QUIZ,
					report: null,
					period: "01:00:00",
					createdAt: new Date(),
					updatedAt: new Date(),
				} as const;

			return await tryAPI(
				"db-core-get-lesson",
				db.query.lesson.findFirst({
					where: {
						id: input.id,
					},
					with: {
						programInfo: true,
					},
				}),
			);
		}),
	search: getRolesProcedure(["admin", "teacher", "scheduler"])
		.input(
			z.object({
				query: z.string().min(3, { message: "Type at least 3 letters" }),
			}),
		)
		.handler(async ({ input: { query } }) => {
			return await getAPI(
				"db-core-search-lessons-query",
				db
					.select()
					.from(schema.lesson)
					.where(query ? sql`${schema.lesson.name} % ${query}` : undefined)
					.orderBy(
						query
							? sql`similarity(${schema.lesson.name}, ${query}) DESC`
							: desc(schema.lesson.createdAt),
					),
				[],
			);
		}),
	create: getRolesProcedure(["admin", "scheduler"])
		.input(
			InsertLessonSchema.omit({
				id: true,
				quiz: true,
				createdAt: true,
				updatedAt: true,
			}),
		)
		.handler(async ({ input }) => {
			return await tryAPI(
				"db-core-create-lesson",
				db.transaction(async (tx) => {
					const lessons = await tx
						.insert(schema.lesson)
						.values(input)
						.returning();

					const lesson = lessons[0];

					if (lesson && input.program) {
						await tx
							.update(schema.program)
							.set({
								lessons: ArrayAppend(schema.program.lessons, lesson.id),
							})
							.where(eq(schema.program.id, input.program));
					}

					return lessons;
				}),
			);
		}),
	update: getRolesProcedure(["admin", "scheduler"])
		.input(
			UpdateLessonSchema.required({
				id: true,
			}),
		)
		.handler(async ({ input }) => {
			return await tryAPI(
				"db-core-update-lesson",
				db
					.update(schema.lesson)
					.set(input)
					.where(eq(schema.lesson.id, input.id))
					.returning(),
			);
		}),
	// Kinds of files uploaded for each lesson id, for the lessons table.
	fileList: getRolesProcedure([
		"admin",
		"scheduler",
		"teacher",
		"qa_auditor",
	]).handler(() => getAPI("aws-s3-list-lesson-files", listLessonFiles(), {})),
	// Links of the lesson files, `null` for the ones never uploaded.
	// Students have no access to these.
	files: getRolesProcedure(["admin", "scheduler", "teacher", "qa_auditor"])
		.input(SelectLessonSchema.pick({ id: true }))
		.handler(async ({ input }) => {
			const lesson =
				input.id === DEMO_ID
					? { name: "Demo Lesson" }
					: await tryAPI(
							"db-core-get-lesson-files",
							db.query.lesson.findFirst({
								where: { id: input.id },
								columns: { name: true },
							}),
						);
			if (!lesson) return { guide: null, worksheet: null };

			const getURL = (kind: LessonFileKind) =>
				tryAPI(
					"aws-s3-presign-lesson-file",
					getLessonFileURLs({
						lessonId: input.id,
						lessonName: lesson.name,
						kind,
					}),
					null,
				);
			const [guide, worksheet] = await Promise.all([
				getURL("guide"),
				getURL("worksheet"),
			]);

			return { guide: guide ?? null, worksheet: worksheet ?? null };
		}),
	fileUploadUrl: getRolesProcedure(["admin", "scheduler"])
		.input(
			SelectLessonSchema.pick({ id: true }).extend({
				kind: LessonFileKindZod,
				contentType: z.string(),
				size: z.number().int().positive(),
			}),
		)
		.handler(async ({ input }) => {
			const { maxSize } = LESSON_FILES[input.kind];
			const types = Object.values(getLessonFileTypes(input.kind));

			if (!types.includes(input.contentType))
				throw getError("INPUT_VALIDATION_FAILED", "File type not allowed");
			if (input.size > maxSize)
				throw getError("INPUT_VALIDATION_FAILED", "File is too large");

			return {
				url: await tryAPI(
					"aws-s3-presign-lesson-file-upload",
					createLessonFileUploadURL({
						lessonId: input.id,
						kind: input.kind,
						contentType: input.contentType,
						size: input.size,
					}),
				),
			};
		}),
	removeFile: getRolesProcedure(["admin", "scheduler"])
		.input(
			SelectLessonSchema.pick({ id: true }).extend({ kind: LessonFileKindZod }),
		)
		.handler(async ({ input }) => {
			await tryAPI(
				"aws-s3-delete-lesson-file",
				deleteLessonFile(input.id, input.kind),
			);
		}),
	// Slots and quiz answers of the lesson are removed by the FK cascade, its
	// files are erased from the bucket here.
	delete: getRolesProcedure(["admin", "scheduler"])
		.input(SelectLessonSchema.pick({ id: true }))
		.handler(async ({ input }) => {
			const deleted = await tryAPI(
				"db-core-delete-lesson",
				db.transaction(async (tx) => {
					const lessons = await tx
						.delete(schema.lesson)
						.where(eq(schema.lesson.id, input.id))
						.returning();

					const lesson = lessons[0];

					if (lesson?.program) {
						await tx
							.update(schema.program)
							.set({
								lessons: sql`array_remove(${schema.program.lessons}, ${lesson.id})`,
							})
							.where(eq(schema.program.id, lesson.program));
					}

					return lessons;
				}),
			);

			await tryAPI(
				"aws-s3-delete-lesson-files",
				Promise.all(
					LessonFileKindZod.options.map((kind) =>
						deleteLessonFile(input.id, kind),
					),
				),
			);

			return deleted;
		}),
};
