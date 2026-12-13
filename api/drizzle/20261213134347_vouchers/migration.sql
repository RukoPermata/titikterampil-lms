CREATE TABLE "vouchers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"code" varchar(20) NOT NULL UNIQUE,
	"title" varchar(100) NOT NULL,
	"quota" integer NOT NULL,
	"used_count" integer DEFAULT 0 NOT NULL,
	"valid_until" varchar(10) NOT NULL,
	"applicable_packages" jsonb DEFAULT '["all"]'::jsonb NOT NULL,
	"status" varchar(20) DEFAULT 'Aktif' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
