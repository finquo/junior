ALTER TABLE "student_course" ADD COLUMN "amount" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "student_course" ADD COLUMN "remaining" integer DEFAULT 0 NOT NULL;--> statement-breakpoint

-- original migration code
-- ALTER TABLE "student_course" ADD COLUMN "currency" char(3) NOT NULL;


-- new migration code
ALTER TABLE "student_course" ADD COLUMN "currency" char(3);--> statement-breakpoint

-- Updating existing rows
UPDATE "student_course" SET "currency" = 'INR' WHERE "currency" IS NULL;--> statement-breakpoint

ALTER TABLE "student_course" ALTER COLUMN "currency" SET NOT NULL;
