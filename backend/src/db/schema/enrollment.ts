import {
	boolean,
	char,
	integer,
	jsonb,
	pgTable,
	text,
	uniqueIndex,
} from "drizzle-orm/pg-core";
import type { CurrencyCodes } from "utils";
import type { Anwser } from "@/config";
import { createdAt, generateId, getId, getTime, updatedAt } from "../utils";
import { answerStatusEnum } from "./common";
import { course, module, video } from "./course";
import { student } from "./student";

export const moduleAnwser = pgTable("module_anwser", {
	id: generateId().primaryKey(),
	studentId: text()
		.notNull()
		.references(() => student.id, { onDelete: "cascade" }),

	moduleId: getId()
		.notNull()
		.references(() => module.id, { onDelete: "cascade" }),
	status: answerStatusEnum().notNull().default("pending"),

	answer: jsonb().$type<Anwser>(),

	createdAt: createdAt(),
	updatedAt: updatedAt(),
});

export const studentCourse = pgTable(
	"student_course",
	{
		id: generateId().primaryKey(),
		studentId: text()
			.notNull()
			.references(() => student.id, { onDelete: "cascade" }),
		courseId: getId()
			.notNull()
			.references(() => course.id, { onDelete: "cascade" }),

		enrolledAt: createdAt("enrolled_at"),
		expiresAt: getTime(),
		completed: boolean().notNull().default(false),

		amount: integer().notNull().default(0),
		remaining: integer().notNull().default(0),
		currency: char({ length: 3 })
			.$type<CurrencyCodes>()
			.notNull()
			.$default(() => "INR"),

		createdAt: createdAt(),
		updatedAt: updatedAt(),
	},
	(table) => [
		uniqueIndex("student_course_student_course_idx").on(
			table.studentId,
			table.courseId,
		),
	],
);

export const studentModuleProgress = pgTable(
	"student_module_progress",
	{
		id: generateId().primaryKey(),
		studentId: text()
			.notNull()
			.references(() => student.id, { onDelete: "cascade" }),
		moduleId: getId()
			.notNull()
			.references(() => module.id, { onDelete: "cascade" }),

		completedAt: createdAt("completed_at"),
	},
	(table) => [
		uniqueIndex("student_module_progress_student_module_idx").on(
			table.studentId,
			table.moduleId,
		),
	],
);

export const studentVideoWatch = pgTable(
	"student_video_watch",
	{
		id: generateId().primaryKey(),
		studentId: text()
			.notNull()
			.references(() => student.id, { onDelete: "cascade" }),
		videoId: getId()
			.notNull()
			.references(() => video.id, { onDelete: "cascade" }),

		watchedAt: createdAt("watched_at"),
		progress: integer("progress").notNull().default(0),
	},
	(table) => [
		uniqueIndex("student_video_watch_student_video_idx").on(
			table.studentId,
			table.videoId,
		),
	],
);
