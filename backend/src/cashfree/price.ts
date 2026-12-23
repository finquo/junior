import { type CurrencyCode, getCurrency, type LocaleCode } from "utils";
import { getAPI, getError } from "@/api/procedure";
import { AllowedCurrencies, offer } from "@/config";
import { db } from "@/services";

/**
 * Single source of truth for what a cart costs. The checkout page shows this
 * and `createOrder` charges exactly this; the client never sends an amount.
 * `amount` per line is that course's share of the final total, so the lines
 * add up to the amount Cashfree charges.
 */
export const priceCourses = async (ids: string[], currency: CurrencyCode) => {
	if (!AllowedCurrencies.some((code) => code === currency)) {
		throw getError("BAD_REQUEST", "Currency is not supported");
	}
	const country = getCurrency(currency)?.main ?? "IN";

	const rows = await getAPI(
		"db-price-courses-query",
		db.query.course.findMany({
			where: { id: { in: ids } },
			columns: {
				id: true,
				name: true,
				description: true,
				language: true,
				price: true,
				anchorPrice: true,
				complimentary: true,
			},
		}),
		[],
	);

	const byId = new Map(rows.map((row) => [row.id, row]));

	const paidIds: string[] = [];
	const paidIdSet = new Set<string>();
	const freeParentById = new Map<string, string>();

	for (const id of ids) {
		if (freeParentById.has(id)) continue;

		const row = byId.get(id);
		if (!row) throw getError("NOT_FOUND", "Course not found");

		paidIds.push(id);
		paidIdSet.add(id);

		for (const freeId of Object.values(row.complimentary ?? {})) {
			if (!freeId || freeId === id || paidIdSet.has(freeId)) continue;
			if (!freeParentById.has(freeId)) {
				freeParentById.set(freeId, id);
			}
		}
	}

	const lines = paidIds.map((id) => {
		const row = byId.get(id);
		if (!row) throw getError("NOT_FOUND", "Course not found");

		const price = row.price[currency];
		if (!price || price <= 0)
			throw getError(
				"BAD_REQUEST",
				`${row.name} is not available in this currency`,
			);

		return {
			courseId: id,
			name: row.name,
			description: row.description,
			language: row.language,
			price,
			anchorPrice: row.anchorPrice[currency] ?? null,
		};
	});

	const freeIds = [...freeParentById.keys()].filter((id) => !paidIdSet.has(id));
	const missingFreeIds = freeIds.filter((id) => !byId.has(id));
	const freeRows =
		missingFreeIds.length > 0
			? await getAPI(
					"db-price-complimentary-courses-query",
					db.query.course.findMany({
						where: { id: { in: missingFreeIds } },
						columns: {
							id: true,
							name: true,
							description: true,
							language: true,
							anchorPrice: true,
						},
					}),
					[],
				)
			: [];
	const freeById = new Map<
		string,
		{
			id: string;
			name: string;
			description: string | null;
			language: LocaleCode;
			anchorPrice: Partial<Record<CurrencyCode, number>>;
		}
	>([
		...rows.map((r) => [r.id, r] as const),
		...freeRows.map((r) => [r.id, r] as const),
	]);

	const subtotal = lines.reduce((sum, line) => sum + line.price, 0);
	const percentage = offer.discounts
		.filter((rule) => lines.length >= rule.count)
		.reduce((best, rule) => Math.max(best, rule.percentage), 0);
	const discount = Math.round((subtotal * percentage) / 100);

	const shares = lines.map((line) =>
		Math.floor((discount * line.price) / subtotal),
	);
	shares[0] = (shares[0] ?? 0) + discount - shares.reduce((a, b) => a + b, 0);

	const paidItems = lines.map((line, index) => ({
		...line,
		discount: shares[index] ?? 0,
		amount: line.price - (shares[index] ?? 0),
		complimentary: false,
		parentId: null as string | null,
	}));

	const complimentaryItems = freeIds.flatMap((id) => {
		const row = freeById.get(id);
		if (!row) return [];
		return [
			{
				courseId: row.id,
				name: row.name,
				description: row.description,
				language: row.language,
				price: 0,
				anchorPrice: row.anchorPrice[currency] ?? null,
				discount: 0,
				amount: 0,
				complimentary: true,
				parentId: freeParentById.get(id) ?? null,
			},
		];
	});

	return {
		country,
		currency,
		items: [...paidItems, ...complimentaryItems],
		subtotal,
		percentage,
		discount,
		amount: subtotal - discount,
	};
};
