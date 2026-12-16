import { pgTable, text } from "drizzle-orm/pg-core";
import { createdAt, generateId, updatedAt } from "../utils";

export const AnalyticsTypes = ["course", "program"] as const;

export const analytics = pgTable("analytics", {
	id: generateId().primaryKey(),
	event: text(),
	orderId: text(),
	type: text({ enum: AnalyticsTypes }),
	fbp: text().unique(),
	fbc: text(),
	metaEventId: text(),
	clientIp: text(),
	clientUa: text(),
	sourceUrl: text(),

	createdAt: createdAt(),
	updatedAt: updatedAt(),
});
