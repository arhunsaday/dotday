SET LOCAL lock_timeout = '5s';--> statement-breakpoint
ALTER TYPE "public"."criterion_type" ADD VALUE IF NOT EXISTS 'duration';--> statement-breakpoint
ALTER TYPE "public"."criterion_type" ADD VALUE IF NOT EXISTS 'time';--> statement-breakpoint
ALTER TABLE "criteria" ADD COLUMN IF NOT EXISTS "goals" jsonb DEFAULT '[]'::jsonb NOT NULL;