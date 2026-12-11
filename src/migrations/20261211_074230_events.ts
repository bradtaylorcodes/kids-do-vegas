import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_events_cost_tier" AS ENUM('free', 'paid');
  CREATE TYPE "public"."enum_events_source_kind" AS ENUM('hand-entered', 'collected');
  CREATE TYPE "public"."enum_events_startsat_tz" AS ENUM('America/Los_Angeles');
  CREATE TYPE "public"."enum_events_endsat_tz" AS ENUM('America/Los_Angeles');
  CREATE TYPE "public"."enum_events_kind" AS ENUM('special', 'regular');
  CREATE TYPE "public"."enum_events_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__events_v_version_cost_tier" AS ENUM('free', 'paid');
  CREATE TYPE "public"."enum__events_v_version_source_kind" AS ENUM('hand-entered', 'collected');
  CREATE TYPE "public"."enum__events_v_version_startsat_tz" AS ENUM('America/Los_Angeles');
  CREATE TYPE "public"."enum__events_v_version_endsat_tz" AS ENUM('America/Los_Angeles');
  CREATE TYPE "public"."enum__events_v_version_kind" AS ENUM('special', 'regular');
  CREATE TYPE "public"."enum__events_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__events_v_published_locale" AS ENUM('en', 'es');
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
  	"starts_at" timestamp(3) with time zone,
  	"startsat_tz" "enum_events_startsat_tz" DEFAULT 'America/Los_Angeles',
  	"ends_at" timestamp(3) with time zone,
  	"endsat_tz" "enum_events_endsat_tz" DEFAULT 'America/Los_Angeles',
  	"parent_resource_id" integer,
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
  	CONSTRAINT "events_parent_resource_location_check" CHECK ("_status" IS DISTINCT FROM 'published' OR "parent_resource_id" IS NULL OR "location_id" IS NOT NULL),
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
  	"version_starts_at" timestamp(3) with time zone,
  	"version_startsat_tz" "enum__events_v_version_startsat_tz" DEFAULT 'America/Los_Angeles',
  	"version_ends_at" timestamp(3) with time zone,
  	"version_endsat_tz" "enum__events_v_version_endsat_tz" DEFAULT 'America/Los_Angeles',
  	"version_parent_resource_id" integer,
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
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "events_id" integer;
  ALTER TABLE "events" ADD CONSTRAINT "events_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "events" ADD CONSTRAINT "events_parent_resource_id_resources_id_fk" FOREIGN KEY ("parent_resource_id") REFERENCES "public"."resources"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "events" ADD CONSTRAINT "events_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE restrict ON UPDATE no action;
  ALTER TABLE "events_locales" ADD CONSTRAINT "events_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_events_v" ADD CONSTRAINT "_events_v_parent_id_events_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_events_v" ADD CONSTRAINT "_events_v_version_organization_id_organizations_id_fk" FOREIGN KEY ("version_organization_id") REFERENCES "public"."organizations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_events_v" ADD CONSTRAINT "_events_v_version_parent_resource_id_resources_id_fk" FOREIGN KEY ("version_parent_resource_id") REFERENCES "public"."resources"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_events_v" ADD CONSTRAINT "_events_v_version_location_id_locations_id_fk" FOREIGN KEY ("version_location_id") REFERENCES "public"."locations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_events_v_locales" ADD CONSTRAINT "_events_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_events_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE UNIQUE INDEX "events_slug_idx" ON "events" USING btree ("slug");
  CREATE INDEX "events_organization_idx" ON "events" USING btree ("organization_id");
  CREATE INDEX "events_parent_resource_idx" ON "events" USING btree ("parent_resource_id");
  CREATE INDEX "events_location_idx" ON "events" USING btree ("location_id");
  CREATE INDEX "events_updated_at_idx" ON "events" USING btree ("updated_at");
  CREATE INDEX "events_created_at_idx" ON "events" USING btree ("created_at");
  CREATE INDEX "events__status_idx" ON "events" USING btree ("_status");
  CREATE UNIQUE INDEX "events_locales_locale_parent_id_unique" ON "events_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "events_locales_parent_id_idx" ON "events_locales" USING btree ("_parent_id");
  CREATE INDEX "_events_v_parent_idx" ON "_events_v" USING btree ("parent_id");
  CREATE INDEX "_events_v_version_version_slug_idx" ON "_events_v" USING btree ("version_slug");
  CREATE INDEX "_events_v_version_version_organization_idx" ON "_events_v" USING btree ("version_organization_id");
  CREATE INDEX "_events_v_version_version_parent_resource_idx" ON "_events_v" USING btree ("version_parent_resource_id");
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
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_events_fk" FOREIGN KEY ("events_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_events_id_idx" ON "payload_locked_documents_rels" USING btree ("events_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Drop the lock table's link to Events first: dropping the table removes its constraint.
  await db.execute(sql`
   ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_events_fk";
  DROP INDEX "payload_locked_documents_rels_events_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "events_id";
  ALTER TABLE "events" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "events_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_events_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_events_v_locales" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "events" CASCADE;
  DROP TABLE "events_locales" CASCADE;
  DROP TABLE "_events_v" CASCADE;
  DROP TABLE "_events_v_locales" CASCADE;
  DROP TYPE "public"."enum_events_cost_tier";
  DROP TYPE "public"."enum_events_source_kind";
  DROP TYPE "public"."enum_events_startsat_tz";
  DROP TYPE "public"."enum_events_endsat_tz";
  DROP TYPE "public"."enum_events_kind";
  DROP TYPE "public"."enum_events_status";
  DROP TYPE "public"."enum__events_v_version_cost_tier";
  DROP TYPE "public"."enum__events_v_version_source_kind";
  DROP TYPE "public"."enum__events_v_version_startsat_tz";
  DROP TYPE "public"."enum__events_v_version_endsat_tz";
  DROP TYPE "public"."enum__events_v_version_kind";
  DROP TYPE "public"."enum__events_v_version_status";
  DROP TYPE "public"."enum__events_v_published_locale";`)
}
