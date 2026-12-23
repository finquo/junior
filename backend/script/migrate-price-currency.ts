import { eq } from "drizzle-orm";
import { type CurrencyCode, getCountryCurrency, isCurrencyCode } from "utils";
import { schema } from "@/db";
import { db } from "@/services";

const dryRun = process.argv.includes("--dry-run");

function convertPriceMap(
	map: Record<string, number>,
	label: string,
): { next: Partial<Record<CurrencyCode, number>>; changed: boolean } {
	const next: Partial<Record<CurrencyCode, number>> = {};
	const legacyEntries: [string, number][] = [];
	let changed = false;

	for (const [key, amount] of Object.entries(map)) {
		if (isCurrencyCode(key)) {
			next[key] = amount;
			continue;
		}
		legacyEntries.push([key, amount]);
	}

	for (const [key, amount] of legacyEntries) {
		const currency = getCountryCurrency(key);
		if (!currency) {
			console.warn(
				`[warn] ${label}: unknown price key "${key}" (${amount}), keeping as-is`,
			);
			(next as Record<string, number>)[key] = amount;
			continue;
		}

		changed = true;
		if (next[currency] !== undefined) {
			console.warn(
				`[warn] ${label}: dropping "${key}" (${amount}) because "${currency}" (${next[currency]}) already exists`,
			);
			continue;
		}

		next[currency] = amount;
	}

	return { next, changed };
}

const [courses, programs] = await Promise.all([
	db
		.select({
			id: schema.course.id,
			name: schema.course.name,
			price: schema.course.price,
			anchorPrice: schema.course.anchorPrice,
		})
		.from(schema.course),
	db
		.select({
			id: schema.program.id,
			name: schema.program.name,
			price: schema.program.price,
		})
		.from(schema.program),
]);

const courseUpdates: {
	id: string;
	name: string;
	price?: Partial<Record<CurrencyCode, number>>;
	anchorPrice?: Partial<Record<CurrencyCode, number>>;
}[] = [];

for (const row of courses) {
	const priceResult = convertPriceMap(row.price, `course ${row.id} price`);
	const anchorResult = convertPriceMap(
		row.anchorPrice,
		`course ${row.id} anchorPrice`,
	);

	if (!priceResult.changed && !anchorResult.changed) continue;

	console.log(
		`[course] ${row.id} (${row.name})`,
		priceResult.changed ? { price: [row.price, priceResult.next] } : {},
		anchorResult.changed
			? { anchorPrice: [row.anchorPrice, anchorResult.next] }
			: {},
	);

	courseUpdates.push({
		id: row.id,
		name: row.name,
		...(priceResult.changed ? { price: priceResult.next } : {}),
		...(anchorResult.changed ? { anchorPrice: anchorResult.next } : {}),
	});
}

const programUpdates: {
	id: string;
	name: string;
	price: Partial<Record<CurrencyCode, number>>;
}[] = [];

for (const row of programs) {
	const priceResult = convertPriceMap(row.price, `program ${row.id} price`);
	if (!priceResult.changed) continue;

	console.log(`[program] ${row.id} (${row.name})`, {
		price: [row.price, priceResult.next],
	});

	programUpdates.push({
		id: row.id,
		name: row.name,
		price: priceResult.next,
	});
}

if (dryRun) {
	console.log(
		`[dry-run] Would update ${courseUpdates.length}/${courses.length} course(s) and ${programUpdates.length}/${programs.length} program(s).`,
	);
	process.exit(0);
}

if (courseUpdates.length > 0 || programUpdates.length > 0) {
	await db.transaction(async (tx) => {
		for (const item of courseUpdates) {
			await tx
				.update(schema.course)
				.set({
					...(item.price ? { price: item.price } : {}),
					...(item.anchorPrice ? { anchorPrice: item.anchorPrice } : {}),
				})
				.where(eq(schema.course.id, item.id));
		}

		for (const item of programUpdates) {
			await tx
				.update(schema.program)
				.set({ price: item.price })
				.where(eq(schema.program.id, item.id));
		}
	});
}

console.log(
	`Done. Updated ${courseUpdates.length}/${courses.length} course(s) and ${programUpdates.length}/${programs.length} program(s).`,
);

process.exit(0);
