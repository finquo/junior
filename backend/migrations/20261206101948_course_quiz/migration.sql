CREATE TABLE "course_anwser" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid(),
	"studentId" text NOT NULL,
	"courseId" text NOT NULL,
	"status" "answer_status" DEFAULT 'pending'::"answer_status" NOT NULL,
	"answer" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "course" ADD COLUMN "quiz" jsonb;--> statement-breakpoint
ALTER TABLE "course_anwser" ADD CONSTRAINT "course_anwser_studentId_student_id_fkey" FOREIGN KEY ("studentId") REFERENCES "student"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "course_anwser" ADD CONSTRAINT "course_anwser_courseId_course_id_fkey" FOREIGN KEY ("courseId") REFERENCES "course"("id") ON DELETE CASCADE;