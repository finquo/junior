ALTER TABLE "course" ADD COLUMN "anchorPrice" jsonb DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "material" ADD COLUMN "trackingId" text;