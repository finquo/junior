import {
	boolean,
	char,
	date,
	index,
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
import { purchaseOrder } from "./payment";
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

export const courseAnwser = pgTable("course_anwser", {
	id: generateId().primaryKey(),
	studentId: text()
		.notNull()
		.references(() => student.id, { onDelete: "cascade" }),

	courseId: getId()
		.notNull()
		.references(() => course.id, { onDelete: "cascade" }),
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
		orderId: text().references(() => purchaseOrder.id, {
			onDelete: "set null",
		}),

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

export const studentDailyActivity = pgTable(
	"student_daily_activity",
	{
		id: generateId().primaryKey(),
		studentId: text()
			.notNull()
			.references(() => student.id, { onDelete: "cascade" }),
		day: date().notNull(),

		watchSeconds: integer("watch_seconds").notNull().default(0),
		videoClicks: integer("video_clicks").notNull().default(0),
		quizSubmits: integer("quiz_submits").notNull().default(0),
		pauseTries: integer("pause_tries").notNull().default(0),
		classesAttended: integer("classes_attended").notNull().default(0),

		createdAt: createdAt(),
		updatedAt: updatedAt(),
	},
	(table) => [
		uniqueIndex("student_daily_activity_student_day_idx").on(
			table.studentId,
			table.day,
		),
		index("student_daily_activity_day_idx").on(table.day),
	],
);
