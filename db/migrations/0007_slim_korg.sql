ALTER TABLE "lab_exercises" ADD COLUMN "level" text DEFAULT 'easy' NOT NULL;--> statement-breakpoint
ALTER TABLE "lab_exercises" ADD COLUMN "hint" text DEFAULT '' NOT NULL;