import { ORPCError } from "@orpc/server";
import { eq } from "drizzle-orm";
import z from "zod";
import { cashfreeMode, createCashfreeOrder } from "@/cashfree/api";
import { findBuyer, findOwnedCourses } from "@/cashfree/buyer";
import { findUsableCoupon } from "@/cashfree/coupon";
import { priceCourses } from "@/cashfree/price";
import { AllowedCurrencyZod, buyerZod, offer, purchaseIdsZod } from "@/config";
import { getCouponAssetFileName } from "@/config/coupon";
import { schema } from "@/db";
import { db } from "@/services";
import { appOrigin } from "@/utils/app-url";
import { getAPI, getError, publicProcedure, tryAPI } from "../procedure";

const currencyZod = AllowedCurrencyZod;
const idsZod = purchaseIdsZod;
const emailZod = buyerZod.shape.email;
const phoneZod = buyerZod.shape.phoneNumber;

export const courseRouter = {
	list: publicProcedure
		.input(z.object({ currency: currencyZod }))
		.handler(async ({ input }) => {
			const rows = await getAPI(
				"db-course-purchase-list",
				db.query.course.findMany({
					columns: {
						id: true,
						name: true,
						description: true,
						language: true,
						price: true,
						anchorPrice: true,
						hidden: true,
					},
					orderBy: { createdAt: "desc" },
				}),
				[],
			);

			return rows
				.filter((row) => (row.price[input.currency] ?? 0) > 0)
				.map((row) => ({
					id: row.id,
					name: row.name,
					description: row.description,
					language: row.language,
					hidden: row.hidden,
					price: row.price[input.currency] ?? 0,
					anchorPrice: row.anchorPrice[input.currency] ?? null,
				}));
		}),
	coupon: publicProcedure
		.input(z.object({ code: z.string().trim().toUpperCase() }))
		.handler(async ({ input }) => {
			try {
				const coupon = await findUsableCoupon(input.code);
				return {
					code: coupon.code,
					percentage: coupon.percentage,
					title: coupon.title,
					description: coupon.description,
					assets: coupon.assets.map((asset) => ({
						title: asset.title,
						description: asset.description ?? null,
						fileName: getCouponAssetFileName(asset),
					})),
					error: null as string | null,
				};
			} catch (error) {
				if (error instanceof ORPCError && error.code === "BAD_REQUEST") {
					return {
						code: input.code,
						percentage: 0,
						title: null as string | null,
						description: null as string | null,
						assets: [] as {
							title: string;
							description: string | null;
							fileName: string;
						}[],
						error: error.message as string | null,
					};
				}
				throw error;
			}
		}),
	quote: publicProcedure
		.input(
			z.object({
				ids: idsZod,
				currency: currencyZod,
				coupon: z.string().trim().toUpperCase().optional(),
			}),
		)
		.handler(async ({ input }) => {
			const coupon = input.coupon
				? await findUsableCoupon(input.coupon)
				: undefined;
			const quote = await priceCourses(input.ids, input.currency, coupon);

			return {
				...quote,
				discounts: offer.discounts,
				/** What the applied code gives, for the checkout to show. Never the storage keys. */
				coupon: coupon
					? {
							code: coupon.code,
							percentage: coupon.percentage,
							title: coupon.title,
							description: coupon.description,
							assets: coupon.assets.map((asset) => ({
								title: asset.title,
								description: asset.description ?? null,
								fileName: getCouponAssetFileName(asset),
							})),
						}
					: null,
			};
		}),
	check: publicProcedure
		.input(z.object({ ids: idsZod, email: emailZod, phoneNumber: phoneZod }))
		.handler(async ({ input }) => {
			const buyer = await findBuyer(input.email, input.phoneNumber);
			const purchased = buyer.user
				? await findOwnedCourses(buyer.user.id, input.ids)
				: [];

			return {
				accountExists: !!buyer.user,
				matchedBy: buyer.matchedBy,
				conflict: buyer.conflict,
				staff: buyer.staffBy,
				purchased,
			};
		}),
	createOrder: publicProcedure
		.input(
			buyerZod.extend({
				ids: idsZod,
				currency: currencyZod,
				coupon: z.string().trim().toUpperCase().optional(),
			}),
		)
		.handler(async ({ input, context }) => {
			const buyer = await findBuyer(input.email, input.phoneNumber);

			if (buyer.nonStudent) {
				const field =
					buyer.staffBy === "both"
						? "email and phone number belong"
						: buyer.staffBy === "phone"
							? "phone number belongs"
							: "email belongs";

				throw getError("BAD_REQUEST", `This ${field} to a staff account`);
			}

			const coupon = input.coupon
				? await findUsableCoupon(input.coupon, {
						email: input.email,
						phoneNumber: input.phoneNumber,
					})
				: undefined;
			const quote = await priceCourses(input.ids, input.currency, coupon);

			if (buyer.user) {
				const paidIds = quote.items
					.filter((item) => !item.complimentary)
					.map((item) => item.courseId);
				const purchased = await findOwnedCourses(buyer.user.id, paidIds);
				if (purchased.length)
					throw getError("BAD_REQUEST", "You already own a selected course");
			}

			const rows = await tryAPI(
				"db-create-purchase-order",
				db
					.insert(schema.purchaseOrder)
					.values({
						type: "course",
						couponId: coupon?.id,
						name: input.name,
						email: input.email,
						phoneNumber: input.phoneNumber,
						country: quote.country,
						currency: quote.currency,
						items: quote.items.map((item) => ({
							id: item.courseId,
							type: "course" as const,
							amount: item.amount,
							...(item.complimentary ? { complimentary: true } : {}),
						})),
						subtotal: quote.subtotal,
						discount: quote.discount,
						amount: quote.amount,
					})
					.returning({ id: schema.purchaseOrder.id }),
			);

			const order = rows?.[0];
			if (!order) throw getError("INTERNAL_SERVER_ERROR", "Order not created");

			try {
				const cashfree = await createCashfreeOrder({
					orderId: order.id,
					amount: quote.amount,
					currency: quote.currency,
					returnUrl: appOrigin(
						context.req.url,
						"/purchase/courses/status?order_id={order_id}",
					),
					customer: {
						id: input.phoneNumber.replace(/\D/g, ""),
						name: input.name,
						email: input.email,
						phoneNumber: input.phoneNumber,
					},
				});

				await tryAPI(
					"db-purchase-order-save-cashfree-id",
					db
						.update(schema.purchaseOrder)
						.set({ cfOrderId: cashfree.cfOrderId })
						.where(eq(schema.purchaseOrder.id, order.id)),
				);

				return {
					orderId: order.id,
					paymentSessionId: cashfree.paymentSessionId,
					mode: cashfreeMode(),
				};
			} catch (error) {
				await tryAPI(
					"db-purchase-order-mark-failed",
					db
						.update(schema.purchaseOrder)
						.set({ status: "failed" })
						.where(eq(schema.purchaseOrder.id, order.id)),
				);

				throw getError("BAD_GATEWAY", "Could not start the payment", error);
			}
		}),
	orderStatus: publicProcedure
		.input(z.object({ id: z.string() }))
		.handler(async ({ input }) => {
			const order = await tryAPI(
				"db-purchase-order-status",
				db.query.purchaseOrder.findFirst({
					where: { id: input.id },
					columns: {
						status: true,
						fulfilledAt: true,
						createdAt: true,
						name: true,
						email: true,
						phoneNumber: true,
						amount: true,
						currency: true,
						items: true,
					},
				}),
			);

			if (!order) throw getError("NOT_FOUND", "Order not found");

			const { user, matchedBy } = await findBuyer(
				order.email ?? "",
				order.phoneNumber ?? "",
			);
			const fulfilled = !!order.fulfilledAt;
			const isNew = Boolean(
				fulfilled && user && user.createdAt >= order.createdAt,
			);

			return {
				status: order.status,
				fulfilled,
				role: user?.role ?? null,
				matchedBy,
				isNew,
				name: order.name ?? "",
				email: order.email ?? "",
				phoneNumber: order.phoneNumber ?? "",
				amount: order.amount,
				currency: order.currency,
				courseIds: order.items
					.filter((item) => item.type === "course")
					.map((item) => item.id),
			};
		}),
	data: publicProcedure
		.input(z.object({ ids: z.string().array() }))
		.handler(async ({ input }) => {
			const rows = await getAPI(
				"db-course-purchase-data",
				db.query.course.findMany({
					where: { id: { in: input.ids } },
					columns: {
						id: true,
						name: true,
						price: true,
						anchorPrice: true,
						language: true,
						complimentary: true,
						modules: true,
						quiz: true,
					},
					with: {
						moduleList: {
							columns: { id: true, quiz: true },
						},
						videos: {
							columns: { id: true, duration: true },
						},
					},
				}),
				[],
			);

			const byId = new Map(rows.map((row) => [row.id, row]));
			const courses = Object.fromEntries(
				input.ids.flatMap((id) => {
					const row = byId.get(id);
					if (!row) return [];
					const moduleCount = row.modules?.length ?? 0;
					const videoCount = row.videos.length;
					const totalDuration = row.videos.reduce(
						(sum, video) => sum + (video.duration ?? 0),
						0,
					);
					const quizCount =
						(row.quiz?.length ?? 0) +
						row.moduleList.reduce(
							(sum, mod) => sum + (mod.quiz?.length ?? 0),
							0,
						);
					return [
						[
							id,
							{
								name: row.name,
								language: row.language,
								amount: row.price,
								originalAmount: row.anchorPrice,
								complimentary: row.complimentary,
								moduleCount,
								videoCount,
								totalDuration,
								quizCount,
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
