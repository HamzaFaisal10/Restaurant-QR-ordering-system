CREATE TABLE "accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "accounts_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "areas" (
	"id" text PRIMARY KEY NOT NULL,
	"venue_id" text NOT NULL,
	"name" text NOT NULL,
	"is_open" boolean DEFAULT true NOT NULL,
	"closed_message" text DEFAULT '' NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assist_requests" (
	"id" text PRIMARY KEY NOT NULL,
	"venue_id" text NOT NULL,
	"table_id" text NOT NULL,
	"type" text NOT NULL,
	"reason" text,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" text PRIMARY KEY NOT NULL,
	"venue_id" text NOT NULL,
	"name" text NOT NULL,
	"name_ur" text,
	"sort" integer DEFAULT 0 NOT NULL,
	"is_available" boolean DEFAULT true NOT NULL,
	"schedule" jsonb
);
--> statement-breakpoint
CREATE TABLE "items" (
	"id" text PRIMARY KEY NOT NULL,
	"venue_id" text NOT NULL,
	"category_id" text NOT NULL,
	"name" text NOT NULL,
	"name_ur" text,
	"description" text DEFAULT '' NOT NULL,
	"description_ur" text,
	"price" integer NOT NULL,
	"photo" text,
	"photo_color" text DEFAULT '#B7834E' NOT NULL,
	"tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"allergens" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_available" boolean DEFAULT true NOT NULL,
	"station_id" text,
	"sort" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "loyalty_cards" (
	"venue_id" text NOT NULL,
	"phone" text NOT NULL,
	"stamps" integer DEFAULT 0 NOT NULL,
	"redeemed" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "loyalty_cards_venue_id_phone_pk" PRIMARY KEY("venue_id","phone")
);
--> statement-breakpoint
CREATE TABLE "modifier_groups" (
	"id" text PRIMARY KEY NOT NULL,
	"item_id" text NOT NULL,
	"name" text NOT NULL,
	"name_ur" text,
	"required" boolean DEFAULT false NOT NULL,
	"min_select" integer DEFAULT 0 NOT NULL,
	"max_select" integer DEFAULT 1 NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "modifiers" (
	"id" text PRIMARY KEY NOT NULL,
	"group_id" text NOT NULL,
	"name" text NOT NULL,
	"name_ur" text,
	"price_delta" integer DEFAULT 0 NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"is_available" boolean DEFAULT true NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "opening_hours" (
	"venue_id" text NOT NULL,
	"day" integer NOT NULL,
	"open" text NOT NULL,
	"close" text NOT NULL,
	"closed" boolean DEFAULT false NOT NULL,
	CONSTRAINT "opening_hours_venue_id_day_pk" PRIMARY KEY("venue_id","day")
);
--> statement-breakpoint
CREATE TABLE "order_items" (
	"id" text PRIMARY KEY NOT NULL,
	"order_id" text NOT NULL,
	"venue_id" text NOT NULL,
	"item_id" text,
	"name" text NOT NULL,
	"qty" integer NOT NULL,
	"unit_price" integer NOT NULL,
	"modifiers" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"notes" text,
	"station_id" text,
	"station_status" text DEFAULT 'new' NOT NULL,
	"started_at" timestamp with time zone,
	"ready_at" timestamp with time zone,
	"bumped_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" text PRIMARY KEY NOT NULL,
	"venue_id" text NOT NULL,
	"code" text NOT NULL,
	"type" text NOT NULL,
	"table_id" text,
	"pickup_at" timestamp with time zone,
	"customer_name" text,
	"phone" text,
	"email" text,
	"note" text,
	"status" text DEFAULT 'placed' NOT NULL,
	"subtotal" integer NOT NULL,
	"service" integer DEFAULT 0 NOT NULL,
	"tax" integer DEFAULT 0 NOT NULL,
	"tip" integer DEFAULT 0 NOT NULL,
	"total" integer NOT NULL,
	"payment_method" text NOT NULL,
	"payment_status" text DEFAULT 'unpaid' NOT NULL,
	"card_brand" text,
	"card_last4" text,
	"refunded_amount" integer DEFAULT 0 NOT NULL,
	"guest_token" text NOT NULL,
	"stamp_awarded" boolean DEFAULT false NOT NULL,
	"is_seed" boolean DEFAULT false NOT NULL,
	"seed_offset_min" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ready_at" timestamp with time zone,
	"completed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "refunds" (
	"id" text PRIMARY KEY NOT NULL,
	"order_id" text NOT NULL,
	"venue_id" text NOT NULL,
	"amount" integer NOT NULL,
	"reason" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "special_days" (
	"id" text PRIMARY KEY NOT NULL,
	"venue_id" text NOT NULL,
	"date" text NOT NULL,
	"label" text NOT NULL,
	"closed" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "specials" (
	"id" text PRIMARY KEY NOT NULL,
	"venue_id" text NOT NULL,
	"item_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"special_price" integer NOT NULL,
	"days" jsonb DEFAULT '[0,1,2,3,4,5,6]'::jsonb NOT NULL,
	"start_time" text DEFAULT '00:00' NOT NULL,
	"end_time" text DEFAULT '23:59' NOT NULL,
	"popup" boolean DEFAULT true NOT NULL,
	"daily_limit" integer,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff" (
	"id" text PRIMARY KEY NOT NULL,
	"venue_id" text NOT NULL,
	"name" text NOT NULL,
	"role" text NOT NULL,
	"email" text,
	"pin_hash" text,
	"last_active_at" timestamp with time zone,
	"last_station" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stations" (
	"id" text PRIMARY KEY NOT NULL,
	"venue_id" text NOT NULL,
	"name" text NOT NULL,
	"kind" text DEFAULT 'kitchen' NOT NULL,
	"printer_name" text DEFAULT '' NOT NULL,
	"auto_print" boolean DEFAULT false NOT NULL,
	"last_seen_at" timestamp with time zone,
	"sort" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tables" (
	"id" text PRIMARY KEY NOT NULL,
	"venue_id" text NOT NULL,
	"area_id" text NOT NULL,
	"label" text NOT NULL,
	"seats" integer DEFAULT 4 NOT NULL,
	"qr_token" text NOT NULL,
	"x" integer DEFAULT 0 NOT NULL,
	"y" integer DEFAULT 0 NOT NULL,
	"w" integer DEFAULT 96 NOT NULL,
	"h" integer DEFAULT 72 NOT NULL,
	"shape" text DEFAULT 'rect' NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "venue_members" (
	"account_id" text NOT NULL,
	"venue_id" text NOT NULL,
	"role" text DEFAULT 'owner' NOT NULL,
	CONSTRAINT "venue_members_account_id_venue_id_pk" PRIMARY KEY("account_id","venue_id")
);
--> statement-breakpoint
CREATE TABLE "venues" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"tagline" text DEFAULT '' NOT NULL,
	"city" text DEFAULT '' NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"wifi" text DEFAULT '' NOT NULL,
	"logo_text" text DEFAULT '' NOT NULL,
	"cover_color" text DEFAULT '#7A3B26' NOT NULL,
	"cover_photo" text,
	"region" text DEFAULT 'intl' NOT NULL,
	"currency" text DEFAULT 'GBP' NOT NULL,
	"locale" text DEFAULT 'en-GB' NOT NULL,
	"timezone" text DEFAULT 'Europe/London' NOT NULL,
	"tax_name" text DEFAULT 'VAT' NOT NULL,
	"tax_bp" integer DEFAULT 2000 NOT NULL,
	"prices_include_tax" boolean DEFAULT true NOT NULL,
	"service_bp" integer DEFAULT 0 NOT NULL,
	"service_enabled" boolean DEFAULT false NOT NULL,
	"tips_enabled" boolean DEFAULT true NOT NULL,
	"tip_options" jsonb DEFAULT '[10,15,20]'::jsonb NOT NULL,
	"payment_methods" jsonb DEFAULT '["card","counter"]'::jsonb NOT NULL,
	"languages" jsonb DEFAULT '["en"]'::jsonb NOT NULL,
	"ordering_status" text DEFAULT 'open' NOT NULL,
	"status_message" text DEFAULT '' NOT NULL,
	"status_requires_ack" boolean DEFAULT false NOT NULL,
	"busy_on" boolean DEFAULT false NOT NULL,
	"busy_eta_min" integer DEFAULT 25 NOT NULL,
	"busy_station_id" text,
	"busy_since" timestamp with time zone,
	"pickup_enabled" boolean DEFAULT true NOT NULL,
	"slot_capacity" integer DEFAULT 6 NOT NULL,
	"loyalty_enabled" boolean DEFAULT true NOT NULL,
	"loyalty_target" integer DEFAULT 8 NOT NULL,
	"loyalty_min_order" integer DEFAULT 1500 NOT NULL,
	"loyalty_reward" text DEFAULT 'a free dessert' NOT NULL,
	"plan" text DEFAULT 'growth' NOT NULL,
	"order_seq" integer DEFAULT 1000 NOT NULL,
	"pickup_seq" integer DEFAULT 20 NOT NULL,
	"history_through" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "venues_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE INDEX "assist_venue_idx" ON "assist_requests" USING btree ("venue_id","status");--> statement-breakpoint
CREATE INDEX "categories_venue_idx" ON "categories" USING btree ("venue_id");--> statement-breakpoint
CREATE INDEX "items_venue_idx" ON "items" USING btree ("venue_id");--> statement-breakpoint
CREATE INDEX "items_category_idx" ON "items" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "modgroups_item_idx" ON "modifier_groups" USING btree ("item_id");--> statement-breakpoint
CREATE INDEX "modifiers_group_idx" ON "modifiers" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "order_items_order_idx" ON "order_items" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "order_items_venue_idx" ON "order_items" USING btree ("venue_id");--> statement-breakpoint
CREATE INDEX "orders_venue_created_idx" ON "orders" USING btree ("venue_id","created_at");--> statement-breakpoint
CREATE INDEX "orders_venue_status_idx" ON "orders" USING btree ("venue_id","status");--> statement-breakpoint
CREATE INDEX "staff_venue_idx" ON "staff" USING btree ("venue_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tables_token_idx" ON "tables" USING btree ("qr_token");--> statement-breakpoint
CREATE INDEX "tables_venue_idx" ON "tables" USING btree ("venue_id");