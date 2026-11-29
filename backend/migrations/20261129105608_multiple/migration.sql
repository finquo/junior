CREATE TABLE "student_course" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid(),
	"studentId" text NOT NULL,
	"courseId" text NOT NULL,
	"enrolled_at" timestamp DEFAULT now() NOT NULL,
	"expiresAt" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "student_module_progress" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid(),
	"studentId" text NOT NULL,
	"moduleId" text NOT NULL,
	"completed_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "student_video_watch" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid(),
	"studentId" text NOT NULL,
	"videoId" text NOT NULL,
	"watched_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "student" DROP CONSTRAINT "student_course_course_id_fkey";--> statement-breakpoint
ALTER TABLE "module" ADD COLUMN "minGapMinutes" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "student" DROP COLUMN "course";--> statement-breakpoint
ALTER TABLE "student" DROP COLUMN "attendedModules";--> statement-breakpoint
ALTER TABLE "student" DROP COLUMN "watchedVideos";--> statement-breakpoint
CREATE UNIQUE INDEX "student_course_student_course_idx" ON "student_course" ("studentId","courseId");--> statement-breakpoint
CREATE UNIQUE INDEX "student_module_progress_student_module_idx" ON "student_module_progress" ("studentId","moduleId");--> statement-breakpoint
CREATE UNIQUE INDEX "student_video_watch_student_video_idx" ON "student_video_watch" ("studentId","videoId");--> statement-breakpoint
ALTER TABLE "student_course" ADD CONSTRAINT "student_course_studentId_student_id_fkey" FOREIGN KEY ("studentId") REFERENCES "student"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "student_course" ADD CONSTRAINT "student_course_courseId_course_id_fkey" FOREIGN KEY ("courseId") REFERENCES "course"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "student_module_progress" ADD CONSTRAINT "student_module_progress_studentId_student_id_fkey" FOREIGN KEY ("studentId") REFERENCES "student"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "student_module_progress" ADD CONSTRAINT "student_module_progress_moduleId_module_id_fkey" FOREIGN KEY ("moduleId") REFERENCES "module"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "student_video_watch" ADD CONSTRAINT "student_video_watch_studentId_student_id_fkey" FOREIGN KEY ("studentId") REFERENCES "student"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "student_video_watch" ADD CONSTRAINT "student_video_watch_videoId_video_id_fkey" FOREIGN KEY ("videoId") REFERENCES "video"("id") ON DELETE CASCADE;