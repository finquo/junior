import { getError, tryAPI } from "@/api/procedure";
import { couponCodeZod } from "@/config/coupon";
import { db } from "@/services";

/**
 * Finds a coupon a buyer can use right now, or throws a message the checkout shows.
 * `buyer` is optional because the quote runs before the buyer fills their details;
 * `createOrder` always passes it, so the per-user limit is enforced when it matters.
 */
export const findUsableCoupon = async (
	code: string,
	buyer?: { email: string; phoneNumber: string },
) => {
	const parsed = couponCodeZod.safeParse(code);
	if (!parsed.success) throw getError("BAD_REQUEST", "Invalid coupon code");

	const coupon = await tryAPI(
		"db-coupon-find-by-code",
		db.query.coupon.findFirst({ where: { code: parsed.data } }),
	);

	if (!coupon || !coupon.active)
		throw getError("BAD_REQUEST", "Invalid coupon code");
	if (coupon.expiresAt && coupon.expiresAt < new Date())
		throw getError("BAD_REQUEST", "This coupon has expired");
	if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses)
		throw getError("BAD_REQUEST", "This coupon has been fully used");

	if (buyer && coupon.maxUsesPerUser !== null) {
		const used = await tryAPI(
			"db-coupon-count-user-uses",
			db.query.purchaseOrder.findMany({
				where: {
					couponId: coupon.id,
					status: "paid",
					OR: [{ email: buyer.email }, { phoneNumber: buyer.phoneNumber }],
				},
				columns: { id: true },
			}),
		);

		if ((used?.length ?? 0) >= coupon.maxUsesPerUser)
			throw getError("BAD_REQUEST", "You have already used this coupon");
	}

	return coupon;
};
