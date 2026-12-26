import { eq } from "drizzle-orm";
import z from "zod";
import { getAPI, getError, getRolesProcedure, tryAPI } from "@/api/procedure";
import { CouponAssetContentTypeZod, couponZod } from "@/config/coupon";
import { schema } from "@/db";
import { db } from "@/services";
import { createCouponAssetUploadURL, deleteCouponAsset } from "@/stream/bucket";
import { couponAssetKey } from "@/stream/paths";

const isUniqueViolation = (error: unknown) =>
	JSON.stringify(error, Object.getOwnPropertyNames(error ?? {})).includes(
		"coupon_code_idx",
	);

export const couponRouter = {
	list: getRolesProcedure(["admin"]).handler(async () => {
		return await getAPI(
			"db-core-list-coupons",
			db.query.coupon.findMany({ orderBy: { createdAt: "desc" } }),
			[],
		);
	}),
	get: getRolesProcedure(["admin"])
		.input(z.object({ id: z.string() }))
		.handler(async ({ input }) => {
			const coupon = await tryAPI(
				"db-core-get-coupon",
				db.query.coupon.findFirst({ where: { id: input.id } }),
			);
			if (!coupon) throw getError("NOT_FOUND", "Coupon not found");

			return coupon;
		}),
	/** Every order placed with this coupon, and the students those paid orders enrolled. */
	usage: getRolesProcedure(["admin"])
		.input(z.object({ id: z.string() }))
		.handler(async ({ input }) => {
			const [orders, enrollments] = await Promise.all([
				getAPI(
					"db-core-coupon-usage-orders",
					db.query.purchaseOrder.findMany({
						where: { couponId: input.id },
						orderBy: { createdAt: "desc" },
					}),
					[],
				),
				getAPI(
					"db-core-coupon-usage-students",
					db.query.studentCourse.findMany({
						where: { order: { couponId: input.id } },
						with: {
							student: { with: { user: true } },
							courseInfo: { columns: { id: true, name: true } },
						},
					}),
					[],
				),
			]);

			// One row per student, with everything they got through this coupon.
			const byStudent = new Map<
				string,
				{
					id: string;
					name: string;
					email: string;
					phoneNumber: string | null;
					courses: string[];
					amount: number;
					currency: string;
					enrolledAt: Date;
				}
			>();

			for (const row of enrollments) {
				const user = row.student?.user;
				if (!user) continue;

				const entry = byStudent.get(row.studentId) ?? {
					id: row.studentId,
					name: user.name,
					email: user.email,
					phoneNumber: user.phoneNumber,
					courses: [],
					amount: 0,
					currency: row.currency,
					enrolledAt: row.enrolledAt,
				};

				entry.courses.push(row.courseInfo?.name ?? row.courseId);
				entry.amount += row.amount;
				byStudent.set(row.studentId, entry);
			}

			return { orders, students: [...byStudent.values()] };
		}),
	/** Presigned PUT for one asset. The browser keeps the returned `key` and sends it back on save. */
	assetUploadUrl: getRolesProcedure(["admin"])
		.input(z.object({ contentType: CouponAssetContentTypeZod }))
		.handler(async ({ input }) => {
			const key = couponAssetKey(crypto.randomUUID());

			return {
				key,
				url: await tryAPI(
					"aws-s3-presign-coupon-asset-upload",
					createCouponAssetUploadURL({
						id: key.slice("coupons/".length),
						contentType: input.contentType,
					}),
				),
			};
		}),
	create: getRolesProcedure(["admin"])
		.input(couponZod)
		.handler(async ({ input, context }) => {
			try {
				const rows = await db
					.insert(schema.coupon)
					.values({ ...input, createdBy: context.user.id })
					.returning({ id: schema.coupon.id });

				return { id: rows[0]?.id };
			} catch (error) {
				if (isUniqueViolation(error))
					throw getError("BAD_REQUEST", "This coupon code already exists");
				throw getError("INTERNAL_SERVER_ERROR", "Coupon not created", error);
			}
		}),
	update: getRolesProcedure(["admin"])
		.input(couponZod.partial().extend({ id: z.string() }))
		.handler(async ({ input }) => {
			const { id, ...values } = input;

			const current = await tryAPI(
				"db-core-get-coupon-for-update",
				db.query.coupon.findFirst({ where: { id } }),
			);
			if (!current) throw getError("NOT_FOUND", "Coupon not found");

			// Files dropped from the list are removed from the bucket.
			if (values.assets) {
				const kept = new Set(values.assets.map((asset) => asset.key));
				for (const asset of current.assets) {
					if (!kept.has(asset.key))
						await tryAPI(
							"aws-s3-delete-coupon-asset",
							deleteCouponAsset(asset.key),
						);
				}
			}

			try {
				await db
					.update(schema.coupon)
					.set(values)
					.where(eq(schema.coupon.id, id));

				return { id };
			} catch (error) {
				if (isUniqueViolation(error))
					throw getError("BAD_REQUEST", "This coupon code already exists");
				throw getError("INTERNAL_SERVER_ERROR", "Coupon not updated", error);
			}
		}),
	/** A used coupon can't be deleted, because paid orders point at it. Deactivate it instead. */
	delete: getRolesProcedure(["admin"])
		.input(z.object({ id: z.string() }))
		.handler(async ({ input }) => {
			const coupon = await tryAPI(
				"db-core-get-coupon-for-delete",
				db.query.coupon.findFirst({ where: { id: input.id } }),
			);
			if (!coupon) throw getError("NOT_FOUND", "Coupon not found");
			if (coupon.usedCount > 0)
				throw getError(
					"BAD_REQUEST",
					"A used coupon can't be deleted. Deactivate it instead",
				);

			for (const asset of coupon.assets)
				await tryAPI(
					"aws-s3-delete-coupon-asset",
					deleteCouponAsset(asset.key),
				);

			await tryAPI(
				"db-core-delete-coupon",
				db.delete(schema.coupon).where(eq(schema.coupon.id, coupon.id)),
			);

			return { id: coupon.id };
		}),
};
