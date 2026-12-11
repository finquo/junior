import { jsonb, pgEnum, pgTable, text } from "drizzle-orm/pg-core";
import type { Address } from "@/config";
import { createdAt, generateId, getId, updatedAt } from "../utils";
import { scheduler } from "./scheduler";
import { student } from "./student";

export const orderStatusEnum = pgEnum("order_status", ["delivered", "packing"]);

export const material = pgTable("material", {
	id: generateId().primaryKey(),
	name: text().notNull(),

	studentId: getId().references(() => student.id, { onDelete: "cascade" }),
	schedulerId: getId().references(() => scheduler.id, { onDelete: "cascade" }),

	lessons: getId().array().default([]),
	programMaterialId: text().notNull(),

	order: orderStatusEnum().notNull().default("packing"),
	shippingAddress: jsonb().$type<Address>().notNull(),

	trackingId: text(),

	createdAt: createdAt(),
	updatedAt: updatedAt(),
});
