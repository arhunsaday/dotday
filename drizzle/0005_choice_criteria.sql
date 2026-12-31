SET LOCAL lock_timeout = '5s';--> statement-breakpoint
ALTER TYPE "public"."criterion_type" ADD VALUE IF NOT EXISTS 'choice';--> statement-breakpoint
ALTER TABLE "criteria" ADD COLUMN IF NOT EXISTS "options" jsonb DEFAULT '[]'::jsonb NOT NULL;
