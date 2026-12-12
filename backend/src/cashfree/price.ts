import { type CountryCodes, getCountryCurrency } from "utils";
import { getAPI, getError } from "@/api/procedure";
import { offer } from "@/config";
import { db } from "@/services";

/**
 * Single source of truth for what a cart costs. The checkout page shows this
 * and `createOrder` charges exactly this; the client never sends an amount.
 * `amount` per line is that course's share of the final total, so the lines
 * add up to the amount Cashfree charges.
 */
export const priceCourses = async (ids: string[], country: CountryCodes) => {
	const currency = getCountryCurrency(country);
	if (!currency) throw getError("BAD_REQUEST", "Country is not supported");

	const rows = await getAPI(
		"db-price-courses-query",
		db.query.course.findMany({
			where: { id: { in: ids } },
			columns: {
				id: true,
				name: true,
				description: true,
				price: true,
				anchorPrice: true,
			},
		}),
		[],
	);

	const byId = new Map(rows.map((row) => [row.id, row]));

	const lines = ids.map((id) => {
		const row = byId.get(id);
		if (!row) throw getError("NOT_FOUND", "Course not found");

		const price = row.price[country];
		if (!price || price <= 0)
			throw getError(
				"BAD_REQUEST",
				`${row.name} is not available in your country`,
			);

		return {
			courseId: id,
			name: row.name,
			description: row.description,
			price,
			anchorPrice: row.anchorPrice[country] ?? null,
		};
	});

	const subtotal = lines.reduce((sum, line) => sum + line.price, 0);
	const percentage = offer.discounts
		.filter((rule) => lines.length >= rule.count)
		.reduce((best, rule) => Math.max(best, rule.percentage), 0);
	const discount = Math.round((subtotal * percentage) / 100);

	const shares = lines.map((line) =>
		Math.floor((discount * line.price) / subtotal),
	);
	shares[0] = (shares[0] ?? 0) + discount - shares.reduce((a, b) => a + b, 0);

	return {
		country,
		currency,
		items: lines.map((line, index) => ({
			...line,
			discount: shares[index] ?? 0,
			amount: line.price - (shares[index] ?? 0),
		})),
		subtotal,
		percentage,
		discount,
		amount: subtotal - discount,
	};
};
