CREATE TABLE "since_lists" (
	"user_id" text PRIMARY KEY NOT NULL,
	"revision" integer NOT NULL,
	"data" jsonb NOT NULL
);
