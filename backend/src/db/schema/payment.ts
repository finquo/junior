import { sql } from "drizzle-orm";
import {
	boolean,
	char,
	check,
	index,
	integer,
	jsonb,
	pgTable,
	text,
	uniqueIndex,
} from "drizzle-orm/pg-core";
import type { CountryCode, CurrencyCode } from "utils";
import type { z } from "zod";
import type { couponAssetZod } from "@/config/coupon";
import {
	type OrderItemTypes,
	OrderStatuses,
	OrderTypes,
	PaymentMethods,
} from "@/config/payment";
import { WebhookTypes } from "@/config/webhook";
import { createdAt, generateId, getTime, updatedAt } from "../utils";
import { user } from "./auth";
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
			.$type<CurrencyCode>()
			.notNull()
			.$default(() => "INR"),
		paymentMethod: text({ enum: PaymentMethods }).notNull(),

		createdAt: createdAt(),
	},
	(table) => [check("amount_positive", sql`${table.amount} > 0`)],
);

export const coupon = pgTable(
	"coupon",
	{
		id: generateId().primaryKey(),
		code: text().notNull(),
		percentage: integer().notNull(),
		active: boolean().notNull().default(true),
		expiresAt: getTime(),

		/** Total paid uses across everyone. Null is unlimited. */
		maxUses: integer(),
		maxUsesPerUser: integer(),
		usedCount: integer().notNull().default(0),

		title: text(),
		description: text(),
		assets: jsonb()
			.$type<z.infer<typeof couponAssetZod>[]>()
			.notNull()
			.default([]),

		createdBy: text().references(() => user.id, { onDelete: "set null" }),
		createdAt: createdAt(),
		updatedAt: updatedAt(),
	},
	(table) => [
		uniqueIndex("coupon_code_idx").on(table.code),
		check(
			"coupon_percentage_range",
			sql`${table.percentage} BETWEEN 0 AND 100`,
		),
	],
);

export const purchaseOrder = pgTable(
	"purchase_order",
	{
		id: generateId().primaryKey(),
		type: text({ enum: OrderTypes }).notNull(),
		status: text({ enum: OrderStatuses }).notNull().default("pending"),

		createdBy: text().references(() => user.id, { onDelete: "set null" }),
		couponId: text().references(() => coupon.id, { onDelete: "set null" }),

		name: text(),
		email: text(),
		phoneNumber: text(),
		country: char({ length: 2 }).$type<CountryCode>(),
		currency: char({ length: 3 }).$type<CurrencyCode>().notNull(),

		items: jsonb()
			.$type<
				{
					id: string;
					type: (typeof OrderItemTypes)[number];
					amount: number;
					complimentary?: boolean;
				}[]
			>()
			.notNull(),
		subtotal: integer().notNull(),
		discount: integer().notNull().default(0),
		amount: integer().notNull(),

		cfOrderId: text(),
		cfPaymentId: text(),
		paymentGroup: text(),
		bankReference: text(),

		expiresAt: getTime(),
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
