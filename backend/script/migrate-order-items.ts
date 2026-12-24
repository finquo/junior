import { eq } from "drizzle-orm";
import { schema } from "@/db";
import { db } from "@/services";

type OldItem = { courseId: string; amount: number; complimentary?: boolean };

const orders = await db
	.select({ id: schema.purchaseOrder.id, items: schema.purchaseOrder.items })
	.from(schema.purchaseOrder);

let updated = 0;

for (const order of orders) {
	const items = order.items as unknown as (Partial<OldItem> & {
		id?: string;
	})[];
	if (!items.some((item) => item.courseId)) continue;

	const next = items.map(({ courseId, ...item }) =>
		courseId ? { ...item, id: courseId, type: "course" } : item,
	);

	await db
		.update(schema.purchaseOrder)
		.set({ items: next as typeof order.items })
		.where(eq(schema.purchaseOrder.id, order.id));
	updated++;
}

console.log(`Updated ${updated}/${orders.length} order(s)`);

process.exit(0);
