ALTER TABLE "assignments" DROP CONSTRAINT "assignments_tek_hedef";--> statement-breakpoint
ALTER TABLE "assignments" ADD COLUMN "course_slug" text;--> statement-breakpoint
ALTER TABLE "assignments" ADD COLUMN "unit_no" integer;--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_unite_cifti" CHECK (("assignments"."course_slug" IS NULL) = ("assignments"."unit_no" IS NULL));--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_tek_hedef" CHECK (num_nonnulls("assignments"."lesson_id", "assignments"."module_id", "assignments"."week_id", "assignments"."course_slug") = 1);