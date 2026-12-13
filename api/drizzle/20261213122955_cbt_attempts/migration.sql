CREATE TABLE "cbt_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"student_id" uuid NOT NULL,
	"tryout_id" integer NOT NULL,
	"level" varchar(20) NOT NULL,
	"exam" jsonb NOT NULL,
	"answers" jsonb DEFAULT '{}' NOT NULL,
	"essay_scores" jsonb DEFAULT '{}' NOT NULL,
	"section" integer DEFAULT 0 NOT NULL,
	"revision" integer DEFAULT 0 NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deadline" timestamp with time zone,
	"submitted_at" timestamp with time zone,
	"final_score" integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX "cbt_active_student_tryout" ON "cbt_attempts" ("student_id","tryout_id") WHERE "submitted_at" is null;--> statement-breakpoint
CREATE INDEX "cbt_student_history" ON "cbt_attempts" ("student_id","started_at");--> statement-breakpoint
CREATE INDEX "cbt_tryout_level" ON "cbt_attempts" ("tryout_id","level");