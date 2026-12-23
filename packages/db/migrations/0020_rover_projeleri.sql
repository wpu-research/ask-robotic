CREATE TABLE "rover_projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"class_id" uuid,
	"task" jsonb NOT NULL,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"report" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" text DEFAULT 'taslak' NOT NULL,
	"submitted_at" timestamp with time zone,
	"grade" integer,
	"rubric" jsonb,
	"feedback" text,
	"graded_by" uuid,
	"graded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rover_projects_status" CHECK ("rover_projects"."status" IN ('taslak','teslim','notlandi','iade')),
	CONSTRAINT "rover_projects_grade" CHECK ("rover_projects"."grade" IS NULL OR ("rover_projects"."grade" BETWEEN 0 AND 100))
);
--> statement-breakpoint
ALTER TABLE "rover_projects" ADD CONSTRAINT "rover_projects_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rover_projects" ADD CONSTRAINT "rover_projects_class_id_classes_id_fk" FOREIGN KEY ("class_id") REFERENCES "public"."classes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rover_projects" ADD CONSTRAINT "rover_projects_graded_by_users_id_fk" FOREIGN KEY ("graded_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "rover_projects_user_class" ON "rover_projects" USING btree ("user_id","class_id");--> statement-breakpoint
CREATE UNIQUE INDEX "rover_projects_user_solo" ON "rover_projects" USING btree ("user_id") WHERE "rover_projects"."class_id" IS NULL;--> statement-breakpoint
CREATE INDEX "rover_projects_class" ON "rover_projects" USING btree ("class_id","status");
