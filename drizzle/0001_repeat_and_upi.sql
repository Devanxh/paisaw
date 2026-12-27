ALTER TABLE "expenses" ADD COLUMN "repeat" text;--> statement-breakpoint
ALTER TABLE "expenses" ADD COLUMN "repeat_day" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "upi" text;