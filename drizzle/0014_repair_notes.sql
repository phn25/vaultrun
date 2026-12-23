CREATE TABLE "repair_notes" (
	"id" serial PRIMARY KEY NOT NULL,
	"machine_id" text NOT NULL,
	"error_code" text,
	"problem" text NOT NULL,
	"fix" text NOT NULL,
	"embedding" vector(1024),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "repair_notes" ADD CONSTRAINT "repair_notes_machine_id_machines_id_fk" FOREIGN KEY ("machine_id") REFERENCES "public"."machines"("id") ON DELETE no action ON UPDATE no action;