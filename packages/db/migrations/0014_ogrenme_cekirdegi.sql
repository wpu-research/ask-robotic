CREATE TABLE "learning_events" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "learning_events_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" uuid NOT NULL,
	"client_id" text NOT NULL,
	"item_id" text NOT NULL,
	"outcome_ids" text[] NOT NULL,
	"correct" boolean NOT NULL,
	"confidence" integer,
	"chosen" integer,
	"distractor" text,
	"ms" integer,
	"source" text NOT NULL,
	"at" timestamp with time zone NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learning_events_conf" CHECK ("learning_events"."confidence" IS NULL OR "learning_events"."confidence" BETWEEN 1 AND 3)
);
--> statement-breakpoint
CREATE TABLE "learning_mastery" (
	"user_id" uuid NOT NULL,
	"outcome_id" text NOT NULL,
	"alpha" double precision NOT NULL,
	"beta" double precision NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "learning_reviews" (
	"user_id" uuid NOT NULL,
	"item_id" text NOT NULL,
	"outcome_ids" text[] NOT NULL,
	"stability" double precision NOT NULL,
	"difficulty" double precision NOT NULL,
	"reps" integer NOT NULL,
	"lapses" integer NOT NULL,
	"last_at" timestamp with time zone NOT NULL,
	"due_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "learning_events" ADD CONSTRAINT "learning_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_mastery" ADD CONSTRAINT "learning_mastery_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_reviews" ADD CONSTRAINT "learning_reviews_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "learning_events_user_client" ON "learning_events" USING btree ("user_id","client_id");--> statement-breakpoint
CREATE INDEX "learning_events_user_at" ON "learning_events" USING btree ("user_id","at");--> statement-breakpoint
CREATE UNIQUE INDEX "learning_mastery_pk" ON "learning_mastery" USING btree ("user_id","outcome_id");--> statement-breakpoint
CREATE INDEX "learning_mastery_outcome" ON "learning_mastery" USING btree ("outcome_id");--> statement-breakpoint
CREATE UNIQUE INDEX "learning_reviews_pk" ON "learning_reviews" USING btree ("user_id","item_id");--> statement-breakpoint
CREATE INDEX "learning_reviews_user_due" ON "learning_reviews" USING btree ("user_id","due_at");