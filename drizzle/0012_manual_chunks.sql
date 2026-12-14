CREATE TABLE "manual_chunks" (
	"id" serial PRIMARY KEY NOT NULL,
	"manual" text NOT NULL,
	"model" text NOT NULL,
	"page" integer NOT NULL,
	"content" text NOT NULL,
	"embedding" vector(1024),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
