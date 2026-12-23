import { sql } from "drizzle-orm";
import { boolean, index, integer, jsonb, pgTable, text } from "drizzle-orm/pg-core";
import type { CurrencyCode, LocaleCode } from "utils";
import type { Quiz } from "@/config";
import { createdAt, generateId, getId, updatedAt } from "../utils";

export const course = pgTable(
	"course",
	{
		id: generateId().primaryKey(),

		name: text().notNull(),
		description: text(),
		language: text().$type<LocaleCode>().notNull(),
		hidden: boolean().notNull().default(true),

		price: jsonb()
			.$type<Partial<Record<CurrencyCode, number>>>()
			.default({})
			.notNull(),
		anchorPrice: jsonb()
			.$type<Partial<Record<CurrencyCode, number>>>()
			.default({})
			.notNull(),
		complimentary: jsonb()
			.$type<Partial<Record<LocaleCode, string>>>()
			.default({})
			.notNull(),

		quiz: jsonb().$type<Quiz[]>(),

		modules: getId().array().default([]),

		createdAt: createdAt(),
		updatedAt: updatedAt(),
	},
	(table) => [
		index("course_name_trigram_idx").using(
			"gin",
			sql`${table.name} gin_trgm_ops`,
		),
	],
);

export const module = pgTable(
	"module",
	{
		id: generateId().primaryKey(),
		course: getId().references(() => course.id, { onDelete: "cascade" }),

		name: text().notNull(),
		description: text(),
		quiz: jsonb().$type<Quiz[]>(),
		minGapMinutes: integer().notNull().default(0),

		videos: getId().array().default([]),

		createdAt: createdAt(),
		updatedAt: updatedAt(),
	},
	(table) => [
		index("module_name_trigram_idx").using(
			"gin",
			sql`${table.name} gin_trgm_ops`,
		),
	],
);

export const video = pgTable(
	"video",
	{
		id: generateId().primaryKey(),
		course: getId().references(() => course.id, { onDelete: "cascade" }),
		module: getId().references(() => module.id, { onDelete: "cascade" }),

		name: text().notNull(),
		description: text(),
		tryAt: integer(),
		quizId: text(),

		duration: integer(), // in seconds

		createdAt: createdAt(),
		updatedAt: updatedAt(),
	},
	(table) => [
		index("video_name_trigram_idx").using(
			"gin",
			sql`${table.name} gin_trgm_ops`,
		),
	],
);
