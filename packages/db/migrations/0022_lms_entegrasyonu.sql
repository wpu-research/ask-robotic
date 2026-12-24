CREATE TABLE "lms_links" (
	"provider" text NOT NULL,
	"external_id" text NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lms_classes" (
	"provider" text NOT NULL,
	"course" text NOT NULL,
	"section" text NOT NULL,
	"class_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lms_sso_nonces" (
	"jti" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "lms_links" ADD CONSTRAINT "lms_links_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lms_classes" ADD CONSTRAINT "lms_classes_class_id_classes_id_fk" FOREIGN KEY ("class_id") REFERENCES "public"."classes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "lms_links_pk" ON "lms_links" USING btree ("provider","external_id");--> statement-breakpoint
CREATE INDEX "lms_links_user" ON "lms_links" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "lms_classes_pk" ON "lms_classes" USING btree ("provider","course","section");
