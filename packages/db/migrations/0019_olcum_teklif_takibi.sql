ALTER TABLE "school_leads" ADD COLUMN "status" text DEFAULT 'yeni' NOT NULL;--> statement-breakpoint
ALTER TABLE "school_leads" ADD COLUMN "owner" text;--> statement-breakpoint
ALTER TABLE "school_leads" ADD COLUMN "next_step" text;--> statement-breakpoint
ALTER TABLE "school_leads" ADD COLUMN "next_step_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "school_leads" ADD COLUMN "admin_note" text;--> statement-breakpoint
ALTER TABLE "school_leads" ADD COLUMN "notify_failed" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "school_leads" ADD COLUMN "updated_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "school_leads" ADD CONSTRAINT "school_leads_status" CHECK ("school_leads"."status" IN ('yeni','arandi','demo','pilot','kazanildi','kaybedildi'));--> statement-breakpoint
CREATE TABLE "analytics_daily" (
	"day" date NOT NULL,
	"path" text NOT NULL,
	"kind" text NOT NULL,
	"source" text NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "analytics_daily_day_path_kind_source_pk" PRIMARY KEY("day","path","kind","source")
);
