CREATE TABLE "accounts" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "closings" (
	"user_id" uuid NOT NULL,
	"month_index" integer NOT NULL,
	"carried_over" text NOT NULL,
	CONSTRAINT "closings_user_id_month_index_pk" PRIMARY KEY("user_id","month_index"),
	CONSTRAINT "closings_carried_over" CHECK ("closings"."carried_over" in ('surplus', 'shortfall'))
);
--> statement-breakpoint
CREATE TABLE "entries" (
	"user_id" uuid NOT NULL,
	"id" text NOT NULL,
	"type" text NOT NULL,
	"description" text NOT NULL,
	"cents" bigint NOT NULL,
	"date" date NOT NULL,
	"withdrawal" boolean DEFAULT false NOT NULL,
	"installment_purchase_id" text,
	"installment_number" smallint,
	"installment_total" smallint,
	"created_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	CONSTRAINT "entries_user_id_id_pk" PRIMARY KEY("user_id","id"),
	CONSTRAINT "entries_type" CHECK ("entries"."type" in ('income', 'expense', 'investment')),
	CONSTRAINT "entries_cents" CHECK ("entries"."cents" > 0),
	CONSTRAINT "entries_withdrawal" CHECK (not "entries"."withdrawal" or "entries"."type" = 'investment'),
	CONSTRAINT "entries_installment" CHECK (num_nulls("entries"."installment_purchase_id", "entries"."installment_number", "entries"."installment_total") in (0, 3))
);
--> statement-breakpoint
CREATE TABLE "limits" (
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"cents" bigint NOT NULL,
	CONSTRAINT "limits_user_id_name_pk" PRIMARY KEY("user_id","name"),
	CONSTRAINT "limits_cents" CHECK ("limits"."cents" > 0)
);
--> statement-breakpoint
CREATE TABLE "tags" (
	"user_id" uuid NOT NULL,
	"type" text NOT NULL,
	"name" text NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "tags_user_id_type_name_pk" PRIMARY KEY("user_id","type","name"),
	CONSTRAINT "tags_type" CHECK ("tags"."type" in ('income', 'expense', 'investment'))
);
--> statement-breakpoint
ALTER TABLE "closings" ADD CONSTRAINT "closings_user_id_accounts_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."accounts"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_user_id_accounts_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."accounts"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "limits" ADD CONSTRAINT "limits_user_id_accounts_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."accounts"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tags" ADD CONSTRAINT "tags_user_id_accounts_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."accounts"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "entries_user_date" ON "entries" USING btree ("user_id","date");