import z from "zod";
import { offer } from "@/config";
import { db } from "@/services";
import { getError, publicProcedure, tryAPI } from "../procedure";

export const courseRouter = {
	data: publicProcedure
		.input(z.object({ ids: z.string().array() }))
		.handler(async ({ input }) => {
			const rows = await tryAPI(
				"db-common-get-user",
				db.query.course.findMany({
					where: { id: { in: input.ids } },
					columns: { id: true, price: true, anchorPrice: true },
				}),
			);

			if (!rows) throw getError("NOT_FOUND", "Courses not found");

			const byId = new Map(rows.map((row) => [row.id, row]));
			const courses = Object.fromEntries(
				input.ids.flatMap((id) => {
					const row = byId.get(id);
					if (!row) return [];
					return [
						[
							id,
							{
								amount: row.price,
								originalAmount: row.anchorPrice,
							},
						] as const,
					];
				}),
			);

			return {
				courses,
				allowCoupons: offer.allowCoupons,
				discounts: offer.discounts,
			};
		}),
};
