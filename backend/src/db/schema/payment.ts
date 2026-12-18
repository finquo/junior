import { sql } from "drizzle-orm";
import {
	char,
	check,
	index,
	integer,
	jsonb,
	pgTable,
	text,
	uniqueIndex,
} from "drizzle-orm/pg-core";
import type { CountryCodes, CurrencyCodes } from "utils";
import { OrderStatuses, OrderTypes, PaymentMethods } from "@/config/payment";
import { WebhookTypes } from "@/config/webhook";
import { createdAt, generateId, getTime, updatedAt } from "../utils";
import { program } from "./program";
import { student } from "./student";

export const programPayment = pgTable(
	"program_payment",
	{
		id: generateId().primaryKey(),
		studentId: text()
			.notNull()
			.references(() => student.id),

		program: text()
			.notNull()
			.references(() => program.id),
		transactionId: text(),

		amount: integer().notNull(),
		paidAt: getTime(),
		currency: char({ length: 3 })
			.$type<CurrencyCodes>()
			.notNull()
			.$default(() => "INR"),
		paymentMethod: text({ enum: PaymentMethods }).notNull(),

		createdAt: createdAt(),
	},
	(table) => [check("amount_positive", sql`${table.amount} > 0`)],
);

export const purchaseOrder = pgTable(
	"purchase_order",
	{
		id: generateId().primaryKey(),
		type: text({ enum: OrderTypes }).notNull(),
		status: text({ enum: OrderStatuses }).notNull().default("pending"),

		name: text().notNull(),
		email: text().notNull(),
		phoneNumber: text().notNull(),
		country: char({ length: 2 }).$type<CountryCodes>().notNull(),
		currency: char({ length: 3 }).$type<CurrencyCodes>().notNull(),

		items: jsonb()
			.$type<{ courseId: string; amount: number; complimentary?: boolean }[]>()
			.notNull(),
		subtotal: integer().notNull(),
		discount: integer().notNull().default(0),
		amount: integer().notNull(),

		cfOrderId: text(),
		cfPaymentId: text(),
		paymentGroup: text(),
		bankReference: text(),

		paidAt: getTime(),
		fulfilledAt: getTime(),

		createdAt: createdAt(),
		updatedAt: updatedAt(),
	},
	(table) => [
		check("order_amount_positive", sql`${table.amount} > 0`),
		uniqueIndex("purchase_order_cf_payment_idx").on(table.cfPaymentId),
		index("purchase_order_phone_idx").on(table.phoneNumber),
	],
);

export const webhookLog = pgTable("webhook_log", {
	id: generateId().primaryKey(),
	type: text({ enum: WebhookTypes }).notNull(),
	key: text().notNull(),
	value: jsonb().notNull(),

	createdAt: createdAt(),
});
