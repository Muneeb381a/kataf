CREATE TABLE "lab_exercises" (
	"id" serial PRIMARY KEY NOT NULL,
	"institute_id" integer DEFAULT 1 NOT NULL,
	"track" text NOT NULL,
	"title" text NOT NULL,
	"instructions" text NOT NULL,
	"starter" text DEFAULT '' NOT NULL,
	"page" text DEFAULT '' NOT NULL,
	"checks" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"setup_sql" text DEFAULT '' NOT NULL,
	"solution_sql" text DEFAULT '' NOT NULL,
	"verify_sql" text DEFAULT '' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_by" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lab_progress" (
	"id" serial PRIMARY KEY NOT NULL,
	"student_id" integer NOT NULL,
	"exercise_id" integer NOT NULL,
	"code" text DEFAULT '' NOT NULL,
	"passed" boolean DEFAULT false NOT NULL,
	"passed_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lab_progress_student_id_exercise_id_unique" UNIQUE("student_id","exercise_id")
);
--> statement-breakpoint
ALTER TABLE "lab_exercises" ADD CONSTRAINT "lab_exercises_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_progress" ADD CONSTRAINT "lab_progress_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_progress" ADD CONSTRAINT "lab_progress_exercise_id_lab_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."lab_exercises"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lab_exercises_institute_id_track_position_index" ON "lab_exercises" USING btree ("institute_id","track","position");