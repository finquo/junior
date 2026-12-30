import z from "zod";

export const COUPON_ASSET_CONTENT_TYPES = [
	"application/pdf",
	"image/jpeg",
	"image/png",
	"image/webp",
] as const;

export const CouponAssetContentTypeZod = z.enum(COUPON_ASSET_CONTENT_TYPES);

const COUPON_ASSET_EXTENSIONS: Record<
	z.infer<typeof CouponAssetContentTypeZod>,
	string
> = {
	"application/pdf": "pdf",
	"image/jpeg": "jpg",
	"image/png": "png",
	"image/webp": "webp",
};

/** The file name a buyer gets: lowercased title with underscores instead of whitespace, plus its extension. */
export const getCouponAssetFileName = (asset: {
	title: string;
	contentType: z.infer<typeof CouponAssetContentTypeZod>;
}) =>
	`${asset.title.trim().toLowerCase().replace(/\s+/g, "_")}.${COUPON_ASSET_EXTENSIONS[asset.contentType]}`;

/** Total size limit across all files on a coupon so they fit in one email (Resend caps total email size at 40 MB Base64-encoded). */
export const COUPON_ASSET_MAX_SIZE = 25 * 1024 * 1024;

export const couponCodeZod = z
	.string()
	.trim()
	.toUpperCase()
	.regex(/^[A-Z0-9_-]{3,32}$/, "Use 3-32 letters, digits, - or _");

/** One uploaded file a coupon gives its buyers. `key` is the S3 object key. */
export const couponAssetZod = z.object({
	key: z.string().min(1),
	/** What the buyer sees, like "Trading cards". It is also the sent file name. */
	title: z.string().trim().min(1, "Enter a title"),
	description: z.string().trim().nullish(),
	contentType: CouponAssetContentTypeZod,
	size: z.number().int().nonnegative().max(COUPON_ASSET_MAX_SIZE),
});

/** What an admin fills to create a coupon. */
export const couponZod = z.object({
	code: couponCodeZod,
	/** 0 is allowed: a coupon that only gives files. */
	percentage: z.number().int().min(0).max(100),
	active: z.boolean().default(true),
	expiresAt: z.coerce.date().nullish(),
	maxUses: z.number().int().positive().nullish(),
	maxUsesPerUser: z.number().int().positive().nullish(),
	title: z.string().trim().nullish(),
	description: z.string().trim().nullish(),
	assets: couponAssetZod
		.array()
		.default([])
		.refine(
			(assets) =>
				assets.reduce((sum, asset) => sum + asset.size, 0) <=
				COUPON_ASSET_MAX_SIZE,
			`Total size of all files must not exceed ${COUPON_ASSET_MAX_SIZE / (1024 * 1024)} MB`,
		),
});
