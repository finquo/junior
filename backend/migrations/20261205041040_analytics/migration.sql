CREATE TABLE "student_daily_activity" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid(),
	"studentId" text NOT NULL,
	"day" date NOT NULL,
	"watch_seconds" integer DEFAULT 0 NOT NULL,
	"video_clicks" integer DEFAULT 0 NOT NULL,
	"quiz_submits" integer DEFAULT 0 NOT NULL,
	"pause_tries" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "student_points" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid(),
	"studentId" text NOT NULL,
	"type" text NOT NULL,
	"point" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "student" ADD COLUMN "points" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "student" ADD COLUMN "streak" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "student" ADD COLUMN "lastActivity" timestamp;--> statement-breakpoint
CREATE UNIQUE INDEX "student_daily_activity_student_day_idx" ON "student_daily_activity" ("studentId","day");--> statement-breakpoint
CREATE INDEX "student_daily_activity_day_idx" ON "student_daily_activity" ("day");--> statement-breakpoint
ALTER TABLE "student_daily_activity" ADD CONSTRAINT "student_daily_activity_studentId_student_id_fkey" FOREIGN KEY ("studentId") REFERENCES "student"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "student_points" ADD CONSTRAINT "student_points_studentId_student_id_fkey" FOREIGN KEY ("studentId") REFERENCES "student"("id") ON DELETE CASCADE;