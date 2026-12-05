CREATE TABLE "applications" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"city" text,
	"course" text NOT NULL,
	"background" text,
	"batch" text,
	"slot" text,
	"message" text,
	"source_page" text,
	"created_at" timestamp with time zone DEFAULT now(),
	"institute_id" integer DEFAULT 1 NOT NULL,
	"status" text DEFAULT 'new' NOT NULL,
	"follow_up_on" date,
	"notes" text,
	"student_id" integer
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" serial PRIMARY KEY NOT NULL,
	"institute_id" integer DEFAULT 1 NOT NULL,
	"user_id" integer,
	"action" text NOT NULL,
	"entity" text NOT NULL,
	"entity_id" integer,
	"details" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "batches" (
	"id" serial PRIMARY KEY NOT NULL,
	"institute_id" integer DEFAULT 1 NOT NULL,
	"course_id" integer NOT NULL,
	"name" text NOT NULL,
	"gender" text NOT NULL,
	"days" text NOT NULL,
	"time" text NOT NULL,
	"teacher" text,
	"room" text,
	"seats" integer DEFAULT 20 NOT NULL,
	"starts_on" date,
	"status" text DEFAULT 'upcoming' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "certificates" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"student_name" text NOT NULL,
	"course" text NOT NULL,
	"issued_on" date DEFAULT now() NOT NULL,
	"revoked" boolean DEFAULT false NOT NULL,
	"institute_id" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "certificates_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "courses" (
	"id" serial PRIMARY KEY NOT NULL,
	"institute_id" integer DEFAULT 1 NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"track" text NOT NULL,
	"weeks" integer,
	"default_fee" integer,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "courses_institute_id_slug_unique" UNIQUE("institute_id","slug")
);
--> statement-breakpoint
CREATE TABLE "enrollments" (
	"id" serial PRIMARY KEY NOT NULL,
	"institute_id" integer DEFAULT 1 NOT NULL,
	"student_id" integer NOT NULL,
	"course_id" integer NOT NULL,
	"batch_id" integer,
	"admitted_on" date NOT NULL,
	"admission_fee" integer DEFAULT 0 NOT NULL,
	"course_fee" integer DEFAULT 0 NOT NULL,
	"discount" integer DEFAULT 0 NOT NULL,
	"discount_reason" text,
	"installments" integer DEFAULT 1 NOT NULL,
	"fee_set_by" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "institutes" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"roll_prefix" text DEFAULT 'AK' NOT NULL,
	"min_attendance" integer DEFAULT 75 NOT NULL,
	"passing_marks" integer DEFAULT 75 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leads" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"business_type" text,
	"interested_in" text NOT NULL,
	"message" text NOT NULL,
	"budget" text,
	"source_page" text,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "students" (
	"id" serial PRIMARY KEY NOT NULL,
	"institute_id" integer DEFAULT 1 NOT NULL,
	"roll_no" text NOT NULL,
	"name" text NOT NULL,
	"father_name" text NOT NULL,
	"cnic" text,
	"dob" date,
	"gender" text NOT NULL,
	"phone" text NOT NULL,
	"whatsapp" text,
	"email" text,
	"address" text,
	"city" text,
	"qualification" text,
	"emergency_name" text,
	"emergency_phone" text,
	"notes" text,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "students_institute_id_roll_no_unique" UNIQUE("institute_id","roll_no")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"institute_id" integer DEFAULT 1 NOT NULL,
	"name" text NOT NULL,
	"username" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" text DEFAULT 'office' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username")
);
--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "batches" ADD CONSTRAINT "batches_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_fee_set_by_users_id_fk" FOREIGN KEY ("fee_set_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;