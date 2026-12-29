CREATE TABLE "pictures" (
	"user_id" text PRIMARY KEY NOT NULL,
	"id" uuid NOT NULL,
	"jpeg" "bytea" NOT NULL,
	"original_url" text,
	CONSTRAINT "pictures_id_unique" UNIQUE("id")
);
--> statement-breakpoint
ALTER TABLE "pictures" ADD CONSTRAINT "pictures_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;