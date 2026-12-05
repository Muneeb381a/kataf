CREATE TABLE "attendance" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" integer NOT NULL,
	"enrollment_id" integer NOT NULL,
	"status" text NOT NULL,
	CONSTRAINT "attendance_session_id_enrollment_id_unique" UNIQUE("session_id","enrollment_id")
);
--> statement-breakpoint
CREATE TABLE "batch_modules" (
	"id" serial PRIMARY KEY NOT NULL,
	"institute_id" integer DEFAULT 1 NOT NULL,
	"batch_id" integer NOT NULL,
	"name" text NOT NULL,
	"started_on" date,
	"done_on" date,
	"link" text,
	"updated_by" integer NOT NULL,
	CONSTRAINT "batch_modules_batch_id_name_unique" UNIQUE("batch_id","name")
);
--> statement-breakpoint
CREATE TABLE "class_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"institute_id" integer DEFAULT 1 NOT NULL,
	"batch_id" integer NOT NULL,
	"held_on" date NOT NULL,
	"topic" text,
	"marked_by" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "class_sessions_batch_id_held_on_unique" UNIQUE("batch_id","held_on")
);
--> statement-breakpoint
ALTER TABLE "batches" ADD COLUMN "teacher_id" integer;--> statement-breakpoint
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_session_id_class_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."class_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_enrollment_id_enrollments_id_fk" FOREIGN KEY ("enrollment_id") REFERENCES "public"."enrollments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_modules" ADD CONSTRAINT "batch_modules_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batch_modules" ADD CONSTRAINT "batch_modules_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "class_sessions" ADD CONSTRAINT "class_sessions_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "class_sessions" ADD CONSTRAINT "class_sessions_marked_by_users_id_fk" FOREIGN KEY ("marked_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "attendance_enrollment_id_index" ON "attendance" USING btree ("enrollment_id");--> statement-breakpoint
ALTER TABLE "batches" ADD CONSTRAINT "batches_teacher_id_users_id_fk" FOREIGN KEY ("teacher_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;