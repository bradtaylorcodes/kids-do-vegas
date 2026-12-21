import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   -- This is a fresh-install schema change. Never silently discard existing Listings.
   DO $$ BEGIN
     IF EXISTS (SELECT 1 FROM resources) OR EXISTS (SELECT 1 FROM events) THEN
       RAISE EXCEPTION 'Unified Listings requires an empty database';
     END IF;
   END $$;
   CREATE TYPE "public"."enum_categories_directories" AS ENUM('outings', 'family', 'both');
  CREATE TYPE "public"."enum_listings_kind" AS ENUM('place', 'service', 'event');
  CREATE TYPE "public"."enum_listings_cost_tier" AS ENUM('free', 'paid');
  CREATE TYPE "public"."enum_listings_source_kind" AS ENUM('hand-entered', 'collected');
  CREATE TYPE "public"."enum_listings_translation_status" AS ENUM('not-translated', 'automatic', 'edited');
  CREATE TYPE "public"."enum_listings_directory_override" AS ENUM('outings', 'family', 'both');
  CREATE TYPE "public"."enum_listings_directories" AS ENUM('outings', 'family', 'both');
  CREATE TYPE "public"."enum_listings_startsat_tz" AS ENUM('America/Los_Angeles');
  CREATE TYPE "public"."enum_listings_endsat_tz" AS ENUM('America/Los_Angeles');
  CREATE TYPE "public"."enum_listings_event_kind" AS ENUM('special', 'regular');
  CREATE TYPE "public"."enum_listings_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__listings_v_version_kind" AS ENUM('place', 'service', 'event');
  CREATE TYPE "public"."enum__listings_v_version_cost_tier" AS ENUM('free', 'paid');
  CREATE TYPE "public"."enum__listings_v_version_source_kind" AS ENUM('hand-entered', 'collected');
  CREATE TYPE "public"."enum__listings_v_version_translation_status" AS ENUM('not-translated', 'automatic', 'edited');
  CREATE TYPE "public"."enum__listings_v_version_directory_override" AS ENUM('outings', 'family', 'both');
  CREATE TYPE "public"."enum__listings_v_version_directories" AS ENUM('outings', 'family', 'both');
  CREATE TYPE "public"."enum__listings_v_version_startsat_tz" AS ENUM('America/Los_Angeles');
  CREATE TYPE "public"."enum__listings_v_version_endsat_tz" AS ENUM('America/Los_Angeles');
  CREATE TYPE "public"."enum__listings_v_version_event_kind" AS ENUM('special', 'regular');
  CREATE TYPE "public"."enum__listings_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__listings_v_published_locale" AS ENUM('en', 'es');
  CREATE TABLE "categories_rels" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "amenities_id" integer
  );

  CREATE TABLE "amenities" (
    "id" serial PRIMARY KEY NOT NULL,
    "slug" varchar NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  CREATE TABLE "amenities_locales" (
    "name" varchar NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" integer NOT NULL
  );

  CREATE TABLE "listings_amenities" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "amenity_id" integer,
    "season_start_month" numeric,
    "season_start_day" numeric,
    "season_end_month" numeric,
    "season_end_day" numeric
  );

  CREATE TABLE "listings" (
    "id" serial PRIMARY KEY NOT NULL,
    "kind" "enum_listings_kind",
    "slug" varchar,
    "age_range_min" numeric,
    "age_range_max" numeric,
    "cost_tier" "enum_listings_cost_tier",
    "organization_id" integer,
    "source_kind" "enum_listings_source_kind" DEFAULT 'hand-entered',
    "source_collector" varchar,
    "source_source_id" varchar,
    "source_url" varchar,
    "last_verified" timestamp(3) with time zone,
    "translation_status" "enum_listings_translation_status" DEFAULT 'not-translated',
    "directory_override" "enum_listings_directory_override",
    "directories" "enum_listings_directories",
    "season_start_month" numeric,
    "season_start_day" numeric,
    "season_end_month" numeric,
    "season_end_day" numeric,
    "website" varchar,
    "phone" varchar,
    "starts_at" timestamp(3) with time zone,
    "startsat_tz" "enum_listings_startsat_tz" DEFAULT 'America/Los_Angeles',
    "ends_at" timestamp(3) with time zone,
    "endsat_tz" "enum_listings_endsat_tz" DEFAULT 'America/Los_Angeles',
    "registration_url" varchar,
    "event_kind" "enum_listings_event_kind" DEFAULT 'special',
    "overrides_kind" boolean DEFAULT false,
    "overrides_hidden" boolean DEFAULT false,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "_status" "enum_listings_status" DEFAULT 'draft',
    CONSTRAINT "listings_age_range_check" CHECK (("age_range_min" IS NULL OR ("age_range_min" BETWEEN 0 AND 227 AND "age_range_min" = trunc("age_range_min"))) AND ("age_range_max" IS NULL OR ("age_range_max" BETWEEN 0 AND 227 AND "age_range_max" = trunc("age_range_max"))) AND ("age_range_min" IS NULL OR "age_range_max" IS NULL OR "age_range_min" <= "age_range_max")),
    CONSTRAINT "listings_collected_source_check" CHECK ("source_kind" IS DISTINCT FROM 'collected' OR (coalesce("source_collector", '') <> '' AND coalesce("source_source_id", '') <> '' AND coalesce("source_url", '') <> '')),
    CONSTRAINT "listings_ends_after_start_check" CHECK ("starts_at" IS NULL OR "ends_at" IS NULL OR "ends_at" >= "starts_at"),
    CONSTRAINT "listings_published_times_check" CHECK ("kind" IS DISTINCT FROM 'event' OR "_status" IS DISTINCT FROM 'published' OR ("starts_at" IS NOT NULL AND "startsat_tz" IS NOT NULL AND "ends_at" IS NOT NULL AND "endsat_tz" IS NOT NULL))
  );

  CREATE TABLE "listings_locales" (
    "title" varchar,
    "description" varchar,
    "price_note" varchar,
    "hours" varchar,
    "schedule" varchar,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" integer NOT NULL
  );

  CREATE TABLE "listings_rels" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "categories_id" integer,
    "locations_id" integer
  );

  CREATE TABLE "_listings_v_version_amenities" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "amenity_id" integer,
    "season_start_month" numeric,
    "season_start_day" numeric,
    "season_end_month" numeric,
    "season_end_day" numeric,
    "_uuid" varchar
  );

  CREATE TABLE "_listings_v" (
    "id" serial PRIMARY KEY NOT NULL,
    "parent_id" integer,
    "version_kind" "enum__listings_v_version_kind",
    "version_slug" varchar,
    "version_age_range_min" numeric,
    "version_age_range_max" numeric,
    "version_cost_tier" "enum__listings_v_version_cost_tier",
    "version_organization_id" integer,
    "version_source_kind" "enum__listings_v_version_source_kind" DEFAULT 'hand-entered',
    "version_source_collector" varchar,
    "version_source_source_id" varchar,
    "version_source_url" varchar,
    "version_last_verified" timestamp(3) with time zone,
    "version_translation_status" "enum__listings_v_version_translation_status" DEFAULT 'not-translated',
    "version_directory_override" "enum__listings_v_version_directory_override",
    "version_directories" "enum__listings_v_version_directories",
    "version_season_start_month" numeric,
    "version_season_start_day" numeric,
    "version_season_end_month" numeric,
    "version_season_end_day" numeric,
    "version_website" varchar,
    "version_phone" varchar,
    "version_starts_at" timestamp(3) with time zone,
    "version_startsat_tz" "enum__listings_v_version_startsat_tz" DEFAULT 'America/Los_Angeles',
    "version_ends_at" timestamp(3) with time zone,
    "version_endsat_tz" "enum__listings_v_version_endsat_tz" DEFAULT 'America/Los_Angeles',
    "version_registration_url" varchar,
    "version_event_kind" "enum__listings_v_version_event_kind" DEFAULT 'special',
    "version_overrides_kind" boolean DEFAULT false,
    "version_overrides_hidden" boolean DEFAULT false,
    "version_updated_at" timestamp(3) with time zone,
    "version_created_at" timestamp(3) with time zone,
    "version__status" "enum__listings_v_version_status" DEFAULT 'draft',
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "snapshot" boolean,
    "published_locale" "enum__listings_v_published_locale",
    "latest" boolean,
    CONSTRAINT "_listings_v_age_range_check" CHECK (("version_age_range_min" IS NULL OR ("version_age_range_min" BETWEEN 0 AND 227 AND "version_age_range_min" = trunc("version_age_range_min"))) AND ("version_age_range_max" IS NULL OR ("version_age_range_max" BETWEEN 0 AND 227 AND "version_age_range_max" = trunc("version_age_range_max"))) AND ("version_age_range_min" IS NULL OR "version_age_range_max" IS NULL OR "version_age_range_min" <= "version_age_range_max")),
    CONSTRAINT "_listings_v_collected_source_check" CHECK ("version_source_kind" IS DISTINCT FROM 'collected' OR (coalesce("version_source_collector", '') <> '' AND coalesce("version_source_source_id", '') <> '' AND coalesce("version_source_url", '') <> '')),
    CONSTRAINT "_listings_v_ends_after_start_check" CHECK ("version_starts_at" IS NULL OR "version_ends_at" IS NULL OR "version_ends_at" >= "version_starts_at")
  );

  CREATE TABLE "_listings_v_locales" (
    "version_title" varchar,
    "version_description" varchar,
    "version_price_note" varchar,
    "version_hours" varchar,
    "version_schedule" varchar,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" integer NOT NULL
  );

  CREATE TABLE "_listings_v_rels" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "categories_id" integer,
    "locations_id" integer
  );

  ALTER TABLE "resources" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "resources_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "resources_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_resources_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_resources_v_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_resources_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "events" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "events_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_events_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_events_v_locales" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "resources" CASCADE;
  DROP TABLE "resources_locales" CASCADE;
  DROP TABLE "resources_rels" CASCADE;
  DROP TABLE "_resources_v" CASCADE;
  DROP TABLE "_resources_v_locales" CASCADE;
  DROP TABLE "_resources_v_rels" CASCADE;
  DROP TABLE "events" CASCADE;
  DROP TABLE "events_locales" CASCADE;
  DROP TABLE "_events_v" CASCADE;
  DROP TABLE "_events_v_locales" CASCADE;
  ALTER TABLE "problem_reports" DROP CONSTRAINT IF EXISTS "problem_reports_one_listing_check";
  ALTER TABLE "problem_reports" DROP CONSTRAINT IF EXISTS "problem_reports_resource_id_resources_id_fk";

  ALTER TABLE "problem_reports" DROP CONSTRAINT IF EXISTS "problem_reports_event_id_events_id_fk";

  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_resources_fk";

  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_events_fk";

  DROP INDEX "problem_reports_resource_idx";
  DROP INDEX "problem_reports_event_idx";
  DROP INDEX "payload_locked_documents_rels_resources_id_idx";
  DROP INDEX "payload_locked_documents_rels_events_id_idx";
  ALTER TABLE "categories" ADD COLUMN "directories" "enum_categories_directories" DEFAULT 'family' NOT NULL;
  -- Some empty installations already have the launch reference seed.
  UPDATE categories SET directories='outings'
  WHERE slug IN ('parks-playgrounds','libraries','museums-attractions','indoor-play','sports-swim','music-arts');
  ALTER TABLE "categories" ADD COLUMN "parent_id" integer;
  ALTER TABLE "problem_reports" ADD COLUMN "listing_id" integer NOT NULL;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "amenities_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "listings_id" integer;
  ALTER TABLE "categories_rels" ADD CONSTRAINT "categories_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "categories_rels" ADD CONSTRAINT "categories_rels_amenities_fk" FOREIGN KEY ("amenities_id") REFERENCES "public"."amenities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "amenities_locales" ADD CONSTRAINT "amenities_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."amenities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "listings_amenities" ADD CONSTRAINT "listings_amenities_amenity_id_amenities_id_fk" FOREIGN KEY ("amenity_id") REFERENCES "public"."amenities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "listings_amenities" ADD CONSTRAINT "listings_amenities_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "listings" ADD CONSTRAINT "listings_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "listings_locales" ADD CONSTRAINT "listings_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "listings_rels" ADD CONSTRAINT "listings_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "listings_rels" ADD CONSTRAINT "listings_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;
  ALTER TABLE "listings_rels" ADD CONSTRAINT "listings_rels_locations_fk" FOREIGN KEY ("locations_id") REFERENCES "public"."locations"("id") ON DELETE restrict ON UPDATE no action;
  ALTER TABLE "_listings_v_version_amenities" ADD CONSTRAINT "_listings_v_version_amenities_amenity_id_amenities_id_fk" FOREIGN KEY ("amenity_id") REFERENCES "public"."amenities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_listings_v_version_amenities" ADD CONSTRAINT "_listings_v_version_amenities_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_listings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_listings_v" ADD CONSTRAINT "_listings_v_parent_id_listings_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."listings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_listings_v" ADD CONSTRAINT "_listings_v_version_organization_id_organizations_id_fk" FOREIGN KEY ("version_organization_id") REFERENCES "public"."organizations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_listings_v_locales" ADD CONSTRAINT "_listings_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_listings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_listings_v_rels" ADD CONSTRAINT "_listings_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_listings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_listings_v_rels" ADD CONSTRAINT "_listings_v_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_listings_v_rels" ADD CONSTRAINT "_listings_v_rels_locations_fk" FOREIGN KEY ("locations_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "categories_rels_order_idx" ON "categories_rels" USING btree ("order");
  CREATE INDEX "categories_rels_parent_idx" ON "categories_rels" USING btree ("parent_id");
  CREATE INDEX "categories_rels_path_idx" ON "categories_rels" USING btree ("path");
  CREATE INDEX "categories_rels_amenities_id_idx" ON "categories_rels" USING btree ("amenities_id");
  CREATE UNIQUE INDEX "amenities_slug_idx" ON "amenities" USING btree ("slug");
  CREATE INDEX "amenities_updated_at_idx" ON "amenities" USING btree ("updated_at");
  CREATE INDEX "amenities_created_at_idx" ON "amenities" USING btree ("created_at");
  CREATE UNIQUE INDEX "amenities_locales_locale_parent_id_unique" ON "amenities_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "amenities_locales_parent_id_idx" ON "amenities_locales" USING btree ("_parent_id");
  CREATE INDEX "listings_amenities_order_idx" ON "listings_amenities" USING btree ("_order");
  CREATE INDEX "listings_amenities_parent_id_idx" ON "listings_amenities" USING btree ("_parent_id");
  CREATE INDEX "listings_amenities_amenity_idx" ON "listings_amenities" USING btree ("amenity_id");
  CREATE INDEX "listings_kind_idx" ON "listings" USING btree ("kind");
  CREATE UNIQUE INDEX "listings_slug_idx" ON "listings" USING btree ("slug");
  CREATE INDEX "listings_age_range_age_range_min_idx" ON "listings" USING btree ("age_range_min");
  CREATE INDEX "listings_age_range_age_range_max_idx" ON "listings" USING btree ("age_range_max");
  CREATE INDEX "listings_cost_tier_idx" ON "listings" USING btree ("cost_tier");
  CREATE INDEX "listings_organization_idx" ON "listings" USING btree ("organization_id");
  CREATE INDEX "listings_directories_idx" ON "listings" USING btree ("directories");
  CREATE INDEX "listings_starts_at_idx" ON "listings" USING btree ("starts_at");
  CREATE INDEX "listings_ends_at_idx" ON "listings" USING btree ("ends_at");
  CREATE INDEX "listings_updated_at_idx" ON "listings" USING btree ("updated_at");
  CREATE INDEX "listings_created_at_idx" ON "listings" USING btree ("created_at");
  CREATE INDEX "listings__status_idx" ON "listings" USING btree ("_status");
  CREATE UNIQUE INDEX "listings_locales_locale_parent_id_unique" ON "listings_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "listings_locales_parent_id_idx" ON "listings_locales" USING btree ("_parent_id");
  CREATE INDEX "listings_rels_order_idx" ON "listings_rels" USING btree ("order");
  CREATE INDEX "listings_rels_parent_idx" ON "listings_rels" USING btree ("parent_id");
  CREATE INDEX "listings_rels_path_idx" ON "listings_rels" USING btree ("path");
  CREATE INDEX "listings_rels_categories_id_idx" ON "listings_rels" USING btree ("categories_id");
  CREATE INDEX "listings_rels_locations_id_idx" ON "listings_rels" USING btree ("locations_id");
  CREATE INDEX "_listings_v_version_amenities_order_idx" ON "_listings_v_version_amenities" USING btree ("_order");
  CREATE INDEX "_listings_v_version_amenities_parent_id_idx" ON "_listings_v_version_amenities" USING btree ("_parent_id");
  CREATE INDEX "_listings_v_version_amenities_amenity_idx" ON "_listings_v_version_amenities" USING btree ("amenity_id");
  CREATE INDEX "_listings_v_parent_idx" ON "_listings_v" USING btree ("parent_id");
  CREATE INDEX "_listings_v_version_version_kind_idx" ON "_listings_v" USING btree ("version_kind");
  CREATE INDEX "_listings_v_version_version_slug_idx" ON "_listings_v" USING btree ("version_slug");
  CREATE INDEX "_listings_v_version_age_range_version_age_range_min_idx" ON "_listings_v" USING btree ("version_age_range_min");
  CREATE INDEX "_listings_v_version_age_range_version_age_range_max_idx" ON "_listings_v" USING btree ("version_age_range_max");
  CREATE INDEX "_listings_v_version_version_cost_tier_idx" ON "_listings_v" USING btree ("version_cost_tier");
  CREATE INDEX "_listings_v_version_version_organization_idx" ON "_listings_v" USING btree ("version_organization_id");
  CREATE INDEX "_listings_v_version_version_directories_idx" ON "_listings_v" USING btree ("version_directories");
  CREATE INDEX "_listings_v_version_version_starts_at_idx" ON "_listings_v" USING btree ("version_starts_at");
  CREATE INDEX "_listings_v_version_version_ends_at_idx" ON "_listings_v" USING btree ("version_ends_at");
  CREATE INDEX "_listings_v_version_version_updated_at_idx" ON "_listings_v" USING btree ("version_updated_at");
  CREATE INDEX "_listings_v_version_version_created_at_idx" ON "_listings_v" USING btree ("version_created_at");
  CREATE INDEX "_listings_v_version_version__status_idx" ON "_listings_v" USING btree ("version__status");
  CREATE INDEX "_listings_v_created_at_idx" ON "_listings_v" USING btree ("created_at");
  CREATE INDEX "_listings_v_updated_at_idx" ON "_listings_v" USING btree ("updated_at");
  CREATE INDEX "_listings_v_snapshot_idx" ON "_listings_v" USING btree ("snapshot");
  CREATE INDEX "_listings_v_published_locale_idx" ON "_listings_v" USING btree ("published_locale");
  CREATE INDEX "_listings_v_latest_idx" ON "_listings_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_listings_v_locales_locale_parent_id_unique" ON "_listings_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_listings_v_locales_parent_id_idx" ON "_listings_v_locales" USING btree ("_parent_id");
  CREATE INDEX "_listings_v_rels_order_idx" ON "_listings_v_rels" USING btree ("order");
  CREATE INDEX "_listings_v_rels_parent_idx" ON "_listings_v_rels" USING btree ("parent_id");
  CREATE INDEX "_listings_v_rels_path_idx" ON "_listings_v_rels" USING btree ("path");
  CREATE INDEX "_listings_v_rels_categories_id_idx" ON "_listings_v_rels" USING btree ("categories_id");
  CREATE INDEX "_listings_v_rels_locations_id_idx" ON "_listings_v_rels" USING btree ("locations_id");
  ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_id_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "problem_reports" ADD CONSTRAINT "problem_reports_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_amenities_fk" FOREIGN KEY ("amenities_id") REFERENCES "public"."amenities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_listings_fk" FOREIGN KEY ("listings_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "categories_parent_idx" ON "categories" USING btree ("parent_id");
  CREATE INDEX "problem_reports_listing_idx" ON "problem_reports" USING btree ("listing_id");
  CREATE INDEX "payload_locked_documents_rels_amenities_id_idx" ON "payload_locked_documents_rels" USING btree ("amenities_id");
  CREATE INDEX "payload_locked_documents_rels_listings_id_idx" ON "payload_locked_documents_rels" USING btree ("listings_id");
  ALTER TABLE "problem_reports" DROP COLUMN "resource_id";
  ALTER TABLE "problem_reports" DROP COLUMN "event_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "resources_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "events_id";
  DROP TYPE "public"."enum_resources_cost_tier";
  DROP TYPE "public"."enum_resources_source_kind";
  DROP TYPE "public"."enum_resources_translation_status";
  DROP TYPE "public"."enum_resources_status";
  DROP TYPE "public"."enum__resources_v_version_cost_tier";
  DROP TYPE "public"."enum__resources_v_version_source_kind";
  DROP TYPE "public"."enum__resources_v_version_translation_status";
  DROP TYPE "public"."enum__resources_v_version_status";
  DROP TYPE "public"."enum__resources_v_published_locale";
  DROP TYPE "public"."enum_events_cost_tier";
  DROP TYPE "public"."enum_events_source_kind";
  DROP TYPE "public"."enum_events_translation_status";
  DROP TYPE "public"."enum_events_startsat_tz";
  DROP TYPE "public"."enum_events_endsat_tz";
  DROP TYPE "public"."enum_events_kind";
  DROP TYPE "public"."enum_events_status";
  DROP TYPE "public"."enum__events_v_version_cost_tier";
  DROP TYPE "public"."enum__events_v_version_source_kind";
  DROP TYPE "public"."enum__events_v_version_translation_status";
  DROP TYPE "public"."enum__events_v_version_startsat_tz";
  DROP TYPE "public"."enum__events_v_version_endsat_tz";
  DROP TYPE "public"."enum__events_v_version_kind";
  DROP TYPE "public"."enum__events_v_version_status";
  DROP TYPE "public"."enum__events_v_published_locale";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DO $$ BEGIN
     IF EXISTS (SELECT 1 FROM listings) THEN
       RAISE EXCEPTION 'Cannot remove populated Listings';
     END IF;
   END $$;
   CREATE TYPE "public"."enum_resources_cost_tier" AS ENUM('free', 'paid');
  CREATE TYPE "public"."enum_resources_source_kind" AS ENUM('hand-entered', 'collected');
  CREATE TYPE "public"."enum_resources_translation_status" AS ENUM('not-translated', 'automatic', 'edited');
  CREATE TYPE "public"."enum_resources_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__resources_v_version_cost_tier" AS ENUM('free', 'paid');
  CREATE TYPE "public"."enum__resources_v_version_source_kind" AS ENUM('hand-entered', 'collected');
  CREATE TYPE "public"."enum__resources_v_version_translation_status" AS ENUM('not-translated', 'automatic', 'edited');
  CREATE TYPE "public"."enum__resources_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__resources_v_published_locale" AS ENUM('en', 'es');
  CREATE TYPE "public"."enum_events_cost_tier" AS ENUM('free', 'paid');
  CREATE TYPE "public"."enum_events_source_kind" AS ENUM('hand-entered', 'collected');
  CREATE TYPE "public"."enum_events_translation_status" AS ENUM('not-translated', 'automatic', 'edited');
  CREATE TYPE "public"."enum_events_startsat_tz" AS ENUM('America/Los_Angeles');
  CREATE TYPE "public"."enum_events_endsat_tz" AS ENUM('America/Los_Angeles');
  CREATE TYPE "public"."enum_events_kind" AS ENUM('special', 'regular');
  CREATE TYPE "public"."enum_events_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__events_v_version_cost_tier" AS ENUM('free', 'paid');
  CREATE TYPE "public"."enum__events_v_version_source_kind" AS ENUM('hand-entered', 'collected');
  CREATE TYPE "public"."enum__events_v_version_translation_status" AS ENUM('not-translated', 'automatic', 'edited');
  CREATE TYPE "public"."enum__events_v_version_startsat_tz" AS ENUM('America/Los_Angeles');
  CREATE TYPE "public"."enum__events_v_version_endsat_tz" AS ENUM('America/Los_Angeles');
  CREATE TYPE "public"."enum__events_v_version_kind" AS ENUM('special', 'regular');
  CREATE TYPE "public"."enum__events_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__events_v_published_locale" AS ENUM('en', 'es');
  CREATE TABLE "resources" (
    "id" serial PRIMARY KEY NOT NULL,
    "slug" varchar,
    "age_range_min" numeric,
    "age_range_max" numeric,
    "cost_tier" "enum_resources_cost_tier",
    "organization_id" integer,
    "source_kind" "enum_resources_source_kind" DEFAULT 'hand-entered',
    "source_collector" varchar,
    "source_source_id" varchar,
    "source_url" varchar,
    "last_verified" timestamp(3) with time zone,
    "translation_status" "enum_resources_translation_status" DEFAULT 'not-translated',
    "category_id" integer,
    "website" varchar,
    "phone" varchar,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "_status" "enum_resources_status" DEFAULT 'draft',
    CONSTRAINT "resources_age_range_check" CHECK (("age_range_min" IS NULL OR ("age_range_min" BETWEEN 0 AND 18 AND "age_range_min" = trunc("age_range_min"))) AND ("age_range_max" IS NULL OR ("age_range_max" BETWEEN 0 AND 18 AND "age_range_max" = trunc("age_range_max"))) AND ("age_range_min" IS NULL OR "age_range_max" IS NULL OR "age_range_min" <= "age_range_max")),
    CONSTRAINT "resources_collected_source_check" CHECK ("source_kind" IS DISTINCT FROM 'collected' OR (coalesce("source_collector", '') <> '' AND coalesce("source_source_id", '') <> '' AND coalesce("source_url", '') <> ''))
  );

  CREATE TABLE "resources_locales" (
    "title" varchar,
    "description" varchar,
    "price_note" varchar,
    "schedule" varchar,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" integer NOT NULL
  );

  CREATE TABLE "resources_rels" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "locations_id" integer
  );

  CREATE TABLE "_resources_v" (
    "id" serial PRIMARY KEY NOT NULL,
    "parent_id" integer,
    "version_slug" varchar,
    "version_age_range_min" numeric,
    "version_age_range_max" numeric,
    "version_cost_tier" "enum__resources_v_version_cost_tier",
    "version_organization_id" integer,
    "version_source_kind" "enum__resources_v_version_source_kind" DEFAULT 'hand-entered',
    "version_source_collector" varchar,
    "version_source_source_id" varchar,
    "version_source_url" varchar,
    "version_last_verified" timestamp(3) with time zone,
    "version_translation_status" "enum__resources_v_version_translation_status" DEFAULT 'not-translated',
    "version_category_id" integer,
    "version_website" varchar,
    "version_phone" varchar,
    "version_updated_at" timestamp(3) with time zone,
    "version_created_at" timestamp(3) with time zone,
    "version__status" "enum__resources_v_version_status" DEFAULT 'draft',
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "snapshot" boolean,
    "published_locale" "enum__resources_v_published_locale",
    "latest" boolean,
    CONSTRAINT "_resources_v_age_range_check" CHECK (("version_age_range_min" IS NULL OR ("version_age_range_min" BETWEEN 0 AND 18 AND "version_age_range_min" = trunc("version_age_range_min"))) AND ("version_age_range_max" IS NULL OR ("version_age_range_max" BETWEEN 0 AND 18 AND "version_age_range_max" = trunc("version_age_range_max"))) AND ("version_age_range_min" IS NULL OR "version_age_range_max" IS NULL OR "version_age_range_min" <= "version_age_range_max")),
    CONSTRAINT "_resources_v_collected_source_check" CHECK ("version_source_kind" IS DISTINCT FROM 'collected' OR (coalesce("version_source_collector", '') <> '' AND coalesce("version_source_source_id", '') <> '' AND coalesce("version_source_url", '') <> ''))
  );

  CREATE TABLE "_resources_v_locales" (
    "version_title" varchar,
    "version_description" varchar,
    "version_price_note" varchar,
    "version_schedule" varchar,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" integer NOT NULL
  );

  CREATE TABLE "_resources_v_rels" (
    "id" serial PRIMARY KEY NOT NULL,
    "order" integer,
    "parent_id" integer NOT NULL,
    "path" varchar NOT NULL,
    "locations_id" integer
  );

  CREATE TABLE "events" (
    "id" serial PRIMARY KEY NOT NULL,
    "slug" varchar,
    "age_range_min" numeric,
    "age_range_max" numeric,
    "cost_tier" "enum_events_cost_tier",
    "organization_id" integer,
    "source_kind" "enum_events_source_kind" DEFAULT 'hand-entered',
    "source_collector" varchar,
    "source_source_id" varchar,
    "source_url" varchar,
    "last_verified" timestamp(3) with time zone,
    "translation_status" "enum_events_translation_status" DEFAULT 'not-translated',
    "starts_at" timestamp(3) with time zone,
    "startsat_tz" "enum_events_startsat_tz" DEFAULT 'America/Los_Angeles',
    "ends_at" timestamp(3) with time zone,
    "endsat_tz" "enum_events_endsat_tz" DEFAULT 'America/Los_Angeles',
    "location_id" integer,
    "registration_url" varchar,
    "kind" "enum_events_kind" DEFAULT 'special',
    "overrides_kind" boolean DEFAULT false,
    "overrides_hidden" boolean DEFAULT false,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "_status" "enum_events_status" DEFAULT 'draft',
    CONSTRAINT "events_age_range_check" CHECK (("age_range_min" IS NULL OR ("age_range_min" BETWEEN 0 AND 18 AND "age_range_min" = trunc("age_range_min"))) AND ("age_range_max" IS NULL OR ("age_range_max" BETWEEN 0 AND 18 AND "age_range_max" = trunc("age_range_max"))) AND ("age_range_min" IS NULL OR "age_range_max" IS NULL OR "age_range_min" <= "age_range_max")),
    CONSTRAINT "events_collected_source_check" CHECK ("source_kind" IS DISTINCT FROM 'collected' OR (coalesce("source_collector", '') <> '' AND coalesce("source_source_id", '') <> '' AND coalesce("source_url", '') <> '')),
    CONSTRAINT "events_ends_after_start_check" CHECK ("starts_at" IS NULL OR "ends_at" IS NULL OR "ends_at" >= "starts_at"),
    CONSTRAINT "events_published_times_check" CHECK ("_status" IS DISTINCT FROM 'published' OR ("starts_at" IS NOT NULL AND "startsat_tz" IS NOT NULL AND "ends_at" IS NOT NULL AND "endsat_tz" IS NOT NULL))
  );

  CREATE TABLE "events_locales" (
    "title" varchar,
    "description" varchar,
    "price_note" varchar,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" integer NOT NULL
  );

  CREATE TABLE "_events_v" (
    "id" serial PRIMARY KEY NOT NULL,
    "parent_id" integer,
    "version_slug" varchar,
    "version_age_range_min" numeric,
    "version_age_range_max" numeric,
    "version_cost_tier" "enum__events_v_version_cost_tier",
    "version_organization_id" integer,
    "version_source_kind" "enum__events_v_version_source_kind" DEFAULT 'hand-entered',
    "version_source_collector" varchar,
    "version_source_source_id" varchar,
    "version_source_url" varchar,
    "version_last_verified" timestamp(3) with time zone,
    "version_translation_status" "enum__events_v_version_translation_status" DEFAULT 'not-translated',
    "version_starts_at" timestamp(3) with time zone,
    "version_startsat_tz" "enum__events_v_version_startsat_tz" DEFAULT 'America/Los_Angeles',
    "version_ends_at" timestamp(3) with time zone,
    "version_endsat_tz" "enum__events_v_version_endsat_tz" DEFAULT 'America/Los_Angeles',
    "version_location_id" integer,
    "version_registration_url" varchar,
    "version_kind" "enum__events_v_version_kind" DEFAULT 'special',
    "version_overrides_kind" boolean DEFAULT false,
    "version_overrides_hidden" boolean DEFAULT false,
    "version_updated_at" timestamp(3) with time zone,
    "version_created_at" timestamp(3) with time zone,
    "version__status" "enum__events_v_version_status" DEFAULT 'draft',
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "snapshot" boolean,
    "published_locale" "enum__events_v_published_locale",
    "latest" boolean,
    CONSTRAINT "_events_v_age_range_check" CHECK (("version_age_range_min" IS NULL OR ("version_age_range_min" BETWEEN 0 AND 18 AND "version_age_range_min" = trunc("version_age_range_min"))) AND ("version_age_range_max" IS NULL OR ("version_age_range_max" BETWEEN 0 AND 18 AND "version_age_range_max" = trunc("version_age_range_max"))) AND ("version_age_range_min" IS NULL OR "version_age_range_max" IS NULL OR "version_age_range_min" <= "version_age_range_max")),
    CONSTRAINT "_events_v_collected_source_check" CHECK ("version_source_kind" IS DISTINCT FROM 'collected' OR (coalesce("version_source_collector", '') <> '' AND coalesce("version_source_source_id", '') <> '' AND coalesce("version_source_url", '') <> '')),
    CONSTRAINT "_events_v_ends_after_start_check" CHECK ("version_starts_at" IS NULL OR "version_ends_at" IS NULL OR "version_ends_at" >= "version_starts_at")
  );

  CREATE TABLE "_events_v_locales" (
    "version_title" varchar,
    "version_description" varchar,
    "version_price_note" varchar,
    "id" serial PRIMARY KEY NOT NULL,
    "_locale" "_locales" NOT NULL,
    "_parent_id" integer NOT NULL
  );

  ALTER TABLE "categories_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "amenities" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "amenities_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "listings_amenities" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "listings" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "listings_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "listings_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_listings_v_version_amenities" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_listings_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_listings_v_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_listings_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "categories_rels" CASCADE;
  DROP TABLE "amenities" CASCADE;
  DROP TABLE "amenities_locales" CASCADE;
  DROP TABLE "listings_amenities" CASCADE;
  DROP TABLE "listings" CASCADE;
  DROP TABLE "listings_locales" CASCADE;
  DROP TABLE "listings_rels" CASCADE;
  DROP TABLE "_listings_v_version_amenities" CASCADE;
  DROP TABLE "_listings_v" CASCADE;
  DROP TABLE "_listings_v_locales" CASCADE;
  DROP TABLE "_listings_v_rels" CASCADE;
  ALTER TABLE "categories" DROP CONSTRAINT IF EXISTS "categories_parent_id_categories_id_fk";

  ALTER TABLE "problem_reports" DROP CONSTRAINT IF EXISTS "problem_reports_listing_id_listings_id_fk";

  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_amenities_fk";

  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_listings_fk";

  DROP INDEX "categories_parent_idx";
  DROP INDEX "problem_reports_listing_idx";
  DROP INDEX "payload_locked_documents_rels_amenities_id_idx";
  DROP INDEX "payload_locked_documents_rels_listings_id_idx";
  ALTER TABLE "problem_reports" ADD COLUMN "resource_id" integer;
  ALTER TABLE "problem_reports" ADD COLUMN "event_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "resources_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "events_id" integer;
  ALTER TABLE "resources" ADD CONSTRAINT "resources_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "resources" ADD CONSTRAINT "resources_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;
  ALTER TABLE "resources_locales" ADD CONSTRAINT "resources_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."resources"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "resources_rels" ADD CONSTRAINT "resources_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."resources"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "resources_rels" ADD CONSTRAINT "resources_rels_locations_fk" FOREIGN KEY ("locations_id") REFERENCES "public"."locations"("id") ON DELETE restrict ON UPDATE no action;
  ALTER TABLE "_resources_v" ADD CONSTRAINT "_resources_v_parent_id_resources_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."resources"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_resources_v" ADD CONSTRAINT "_resources_v_version_organization_id_organizations_id_fk" FOREIGN KEY ("version_organization_id") REFERENCES "public"."organizations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_resources_v" ADD CONSTRAINT "_resources_v_version_category_id_categories_id_fk" FOREIGN KEY ("version_category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_resources_v_locales" ADD CONSTRAINT "_resources_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_resources_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_resources_v_rels" ADD CONSTRAINT "_resources_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_resources_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_resources_v_rels" ADD CONSTRAINT "_resources_v_rels_locations_fk" FOREIGN KEY ("locations_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events" ADD CONSTRAINT "events_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "events" ADD CONSTRAINT "events_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE restrict ON UPDATE no action;
  ALTER TABLE "events_locales" ADD CONSTRAINT "events_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_events_v" ADD CONSTRAINT "_events_v_parent_id_events_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_events_v" ADD CONSTRAINT "_events_v_version_organization_id_organizations_id_fk" FOREIGN KEY ("version_organization_id") REFERENCES "public"."organizations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_events_v" ADD CONSTRAINT "_events_v_version_location_id_locations_id_fk" FOREIGN KEY ("version_location_id") REFERENCES "public"."locations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_events_v_locales" ADD CONSTRAINT "_events_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_events_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "resources_slug_idx" ON "resources" USING btree ("slug");
  CREATE INDEX "resources_organization_idx" ON "resources" USING btree ("organization_id");
  CREATE INDEX "resources_category_idx" ON "resources" USING btree ("category_id");
  CREATE INDEX "resources_updated_at_idx" ON "resources" USING btree ("updated_at");
  CREATE INDEX "resources_created_at_idx" ON "resources" USING btree ("created_at");
  CREATE INDEX "resources__status_idx" ON "resources" USING btree ("_status");
  CREATE UNIQUE INDEX "resources_locales_locale_parent_id_unique" ON "resources_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "resources_locales_parent_id_idx" ON "resources_locales" USING btree ("_parent_id");
  CREATE INDEX "resources_rels_order_idx" ON "resources_rels" USING btree ("order");
  CREATE INDEX "resources_rels_parent_idx" ON "resources_rels" USING btree ("parent_id");
  CREATE INDEX "resources_rels_path_idx" ON "resources_rels" USING btree ("path");
  CREATE INDEX "resources_rels_locations_id_idx" ON "resources_rels" USING btree ("locations_id");
  CREATE INDEX "_resources_v_parent_idx" ON "_resources_v" USING btree ("parent_id");
  CREATE INDEX "_resources_v_version_version_slug_idx" ON "_resources_v" USING btree ("version_slug");
  CREATE INDEX "_resources_v_version_version_organization_idx" ON "_resources_v" USING btree ("version_organization_id");
  CREATE INDEX "_resources_v_version_version_category_idx" ON "_resources_v" USING btree ("version_category_id");
  CREATE INDEX "_resources_v_version_version_updated_at_idx" ON "_resources_v" USING btree ("version_updated_at");
  CREATE INDEX "_resources_v_version_version_created_at_idx" ON "_resources_v" USING btree ("version_created_at");
  CREATE INDEX "_resources_v_version_version__status_idx" ON "_resources_v" USING btree ("version__status");
  CREATE INDEX "_resources_v_created_at_idx" ON "_resources_v" USING btree ("created_at");
  CREATE INDEX "_resources_v_updated_at_idx" ON "_resources_v" USING btree ("updated_at");
  CREATE INDEX "_resources_v_snapshot_idx" ON "_resources_v" USING btree ("snapshot");
  CREATE INDEX "_resources_v_published_locale_idx" ON "_resources_v" USING btree ("published_locale");
  CREATE INDEX "_resources_v_latest_idx" ON "_resources_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_resources_v_locales_locale_parent_id_unique" ON "_resources_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_resources_v_locales_parent_id_idx" ON "_resources_v_locales" USING btree ("_parent_id");
  CREATE INDEX "_resources_v_rels_order_idx" ON "_resources_v_rels" USING btree ("order");
  CREATE INDEX "_resources_v_rels_parent_idx" ON "_resources_v_rels" USING btree ("parent_id");
  CREATE INDEX "_resources_v_rels_path_idx" ON "_resources_v_rels" USING btree ("path");
  CREATE INDEX "_resources_v_rels_locations_id_idx" ON "_resources_v_rels" USING btree ("locations_id");
  CREATE UNIQUE INDEX "events_slug_idx" ON "events" USING btree ("slug");
  CREATE INDEX "events_organization_idx" ON "events" USING btree ("organization_id");
  CREATE INDEX "events_location_idx" ON "events" USING btree ("location_id");
  CREATE INDEX "events_updated_at_idx" ON "events" USING btree ("updated_at");
  CREATE INDEX "events_created_at_idx" ON "events" USING btree ("created_at");
  CREATE INDEX "events__status_idx" ON "events" USING btree ("_status");
  CREATE UNIQUE INDEX "events_locales_locale_parent_id_unique" ON "events_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "events_locales_parent_id_idx" ON "events_locales" USING btree ("_parent_id");
  CREATE INDEX "_events_v_parent_idx" ON "_events_v" USING btree ("parent_id");
  CREATE INDEX "_events_v_version_version_slug_idx" ON "_events_v" USING btree ("version_slug");
  CREATE INDEX "_events_v_version_version_organization_idx" ON "_events_v" USING btree ("version_organization_id");
  CREATE INDEX "_events_v_version_version_location_idx" ON "_events_v" USING btree ("version_location_id");
  CREATE INDEX "_events_v_version_version_updated_at_idx" ON "_events_v" USING btree ("version_updated_at");
  CREATE INDEX "_events_v_version_version_created_at_idx" ON "_events_v" USING btree ("version_created_at");
  CREATE INDEX "_events_v_version_version__status_idx" ON "_events_v" USING btree ("version__status");
  CREATE INDEX "_events_v_created_at_idx" ON "_events_v" USING btree ("created_at");
  CREATE INDEX "_events_v_updated_at_idx" ON "_events_v" USING btree ("updated_at");
  CREATE INDEX "_events_v_snapshot_idx" ON "_events_v" USING btree ("snapshot");
  CREATE INDEX "_events_v_published_locale_idx" ON "_events_v" USING btree ("published_locale");
  CREATE INDEX "_events_v_latest_idx" ON "_events_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_events_v_locales_locale_parent_id_unique" ON "_events_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_events_v_locales_parent_id_idx" ON "_events_v_locales" USING btree ("_parent_id");
  ALTER TABLE "problem_reports" ADD CONSTRAINT "problem_reports_resource_id_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."resources"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "problem_reports" ADD CONSTRAINT "problem_reports_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_resources_fk" FOREIGN KEY ("resources_id") REFERENCES "public"."resources"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_events_fk" FOREIGN KEY ("events_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "problem_reports_resource_idx" ON "problem_reports" USING btree ("resource_id");
  CREATE INDEX "problem_reports_event_idx" ON "problem_reports" USING btree ("event_id");
  CREATE INDEX "payload_locked_documents_rels_resources_id_idx" ON "payload_locked_documents_rels" USING btree ("resources_id");
  CREATE INDEX "payload_locked_documents_rels_events_id_idx" ON "payload_locked_documents_rels" USING btree ("events_id");
  ALTER TABLE "categories" DROP COLUMN "directories";
  ALTER TABLE "categories" DROP COLUMN "parent_id";
  ALTER TABLE "problem_reports" DROP COLUMN "listing_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "amenities_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "listings_id";
  ALTER TABLE "problem_reports" ADD CONSTRAINT "problem_reports_one_listing_check" CHECK (num_nonnulls("resource_id", "event_id") = 1);
  DROP TYPE "public"."enum_categories_directories";
  DROP TYPE "public"."enum_listings_kind";
  DROP TYPE "public"."enum_listings_cost_tier";
  DROP TYPE "public"."enum_listings_source_kind";
  DROP TYPE "public"."enum_listings_translation_status";
  DROP TYPE "public"."enum_listings_directory_override";
  DROP TYPE "public"."enum_listings_directories";
  DROP TYPE "public"."enum_listings_startsat_tz";
  DROP TYPE "public"."enum_listings_endsat_tz";
  DROP TYPE "public"."enum_listings_event_kind";
  DROP TYPE "public"."enum_listings_status";
  DROP TYPE "public"."enum__listings_v_version_kind";
  DROP TYPE "public"."enum__listings_v_version_cost_tier";
  DROP TYPE "public"."enum__listings_v_version_source_kind";
  DROP TYPE "public"."enum__listings_v_version_translation_status";
  DROP TYPE "public"."enum__listings_v_version_directory_override";
  DROP TYPE "public"."enum__listings_v_version_directories";
  DROP TYPE "public"."enum__listings_v_version_startsat_tz";
  DROP TYPE "public"."enum__listings_v_version_endsat_tz";
  DROP TYPE "public"."enum__listings_v_version_event_kind";
  DROP TYPE "public"."enum__listings_v_version_status";
  DROP TYPE "public"."enum__listings_v_published_locale";`)
}
