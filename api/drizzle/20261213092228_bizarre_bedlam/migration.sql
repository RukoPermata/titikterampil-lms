CREATE TABLE "users" (
    "id" serial PRIMARY KEY,
    "whatsapp_id" varchar(50) NOT NULL,
    "fullname" varchar(255) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tryouts" (
	"id" serial PRIMARY KEY,
	"title" varchar(255) NOT NULL,
	"level" varchar(20) NOT NULL,
	"grade" varchar(30) NOT NULL,
	"subject" varchar(100) NOT NULL,
	"category" varchar(100),
	"description" text,
	"active_period" varchar(100),
	"duration_minutes" integer NOT NULL,
	"price" integer DEFAULT 0 NOT NULL,
	"is_free" boolean DEFAULT true NOT NULL,
	"status" varchar(20) DEFAULT 'draft' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tryout_subtests" (
	"id" serial PRIMARY KEY,
	"tryout_id" integer NOT NULL,
	"title" varchar(150) NOT NULL,
	"description" text,
	"duration_minutes" integer NOT NULL,
	"sort_order" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "tryout_subtests" ADD CONSTRAINT "tryout_subtests_tryout_id_tryouts_id_fkey" FOREIGN KEY ("tryout_id") REFERENCES "tryouts"("id") ON DELETE CASCADE;