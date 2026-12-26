CREATE TABLE "coupon" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid(),
	"code" text NOT NULL,
	"percentage" integer NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"expiresAt" timestamp,
	"maxUses" integer,
	"maxUsesPerUser" integer,
	"usedCount" integer DEFAULT 0 NOT NULL,
	"title" text,
	"description" text,
	"assets" jsonb DEFAULT '[]' NOT NULL,
	"createdBy" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "coupon_percentage_range" CHECK ("percentage" BETWEEN 0 AND 100)
);
--> statement-breakpoint
ALTER TABLE "purchase_order" ADD COLUMN "couponId" text;--> statement-breakpoint
CREATE UNIQUE INDEX "coupon_code_idx" ON "coupon" ("code");--> statement-breakpoint
ALTER TABLE "coupon" ADD CONSTRAINT "coupon_createdBy_user_id_fkey" FOREIGN KEY ("createdBy") REFERENCES "user"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "purchase_order" ADD CONSTRAINT "purchase_order_couponId_coupon_id_fkey" FOREIGN KEY ("couponId") REFERENCES "coupon"("id") ON DELETE SET NULL;