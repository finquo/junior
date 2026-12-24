ALTER TABLE "purchase_order" ADD COLUMN "createdBy" text;--> statement-breakpoint
ALTER TABLE "purchase_order" ADD COLUMN "expiresAt" timestamp;--> statement-breakpoint
ALTER TABLE "purchase_order" ALTER COLUMN "name" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "purchase_order" ALTER COLUMN "email" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "purchase_order" ALTER COLUMN "phoneNumber" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "purchase_order" ALTER COLUMN "country" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "purchase_order" ADD CONSTRAINT "purchase_order_createdBy_user_id_fkey" FOREIGN KEY ("createdBy") REFERENCES "user"("id") ON DELETE SET NULL;