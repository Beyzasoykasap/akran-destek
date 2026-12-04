ALTER TABLE "student_progress" ALTER COLUMN "completed_at" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "student_progress" ALTER COLUMN "completed_at" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "content_items" ADD COLUMN "duration_min" integer DEFAULT 5 NOT NULL;--> statement-breakpoint
ALTER TABLE "student_progress" ADD COLUMN "position" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "student_progress" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;