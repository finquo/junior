import { sql } from "drizzle-orm";
import { index, interval, jsonb, pgTable, text } from "drizzle-orm/pg-core";
import type { LanguageCodes } from "utils";
import type { Anwser, Quiz } from "@/config/quiz";
import type { LessonReport } from "@/config/summary";
import { createdAt, generateId, getId, updatedAt } from "../utils";
import { answerStatusEnum } from "./common";
import { program } from "./program";
import { student } from "./student";

export const lesson = pgTable(
	"lesson",
	{
		id: generateId().primaryKey(),

		name: text().notNull(),
		description: text(),
		language: text().$type<LanguageCodes>().notNull(),
		program: getId().references(() => program.id, { onDelete: "cascade" }),

		quiz: jsonb().$type<Quiz[]>(),
		report: jsonb().$type<LessonReport>(),
		period: interval({ fields: "hour to minute" }).default(
			sql`INTERVAL '1' HOUR`,
		),

		createdAt: createdAt(),
		updatedAt: updatedAt(),
	},
	(table) => [
		index("lesson_name_trigram_idx").using(
			"gin",
			sql`${table.name} gin_trgm_ops`,
		),
	],
);

export const lessonAnwser = pgTable("lesson_anwser", {
	id: generateId().primaryKey(),
	studentId: getId().references(() => student.id, { onDelete: "cascade" }),

	lessonId: getId().references(() => lesson.id, { onDelete: "cascade" }),
	status: answerStatusEnum().notNull().default("pending"),

	answer: jsonb().$type<Anwser>(),

	createdAt: createdAt(),
	updatedAt: updatedAt(),
});
