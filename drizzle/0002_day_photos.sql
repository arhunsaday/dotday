SET LOCAL lock_timeout = '5s';--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "photos" jsonb;