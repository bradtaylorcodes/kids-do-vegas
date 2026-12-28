import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_listings_evidence_rule" AS ENUM('free-unless-fee-stated', 'all-ages-unless-stated', 'splash-pad-season');
  CREATE TYPE "public"."enum_listings_source_checked_against" AS ENUM('official-website', 'city-data');
  CREATE TYPE "public"."enum__listings_v_version_evidence_rule" AS ENUM('free-unless-fee-stated', 'all-ages-unless-stated', 'splash-pad-season');
  CREATE TYPE "public"."enum__listings_v_version_source_checked_against" AS ENUM('official-website', 'city-data');
  ALTER TYPE "public"."enum_listings_source_kind" ADD VALUE 'researched';
  ALTER TYPE "public"."enum__listings_v_version_source_kind" ADD VALUE 'researched';
  CREATE TABLE "listings_evidence" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"fact" varchar,
  	"value" varchar,
  	"rule" "enum_listings_evidence_rule",
  	"quote" varchar,
  	"url" varchar,
  	"read_on" timestamp(3) with time zone
  );
  
  CREATE TABLE "_listings_v_version_evidence" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"fact" varchar,
  	"value" varchar,
  	"rule" "enum__listings_v_version_evidence_rule",
  	"quote" varchar,
  	"url" varchar,
  	"read_on" timestamp(3) with time zone,
  	"_uuid" varchar
  );
  
  ALTER TABLE "listings" ADD COLUMN "source_checked_on" timestamp(3) with time zone;
  ALTER TABLE "listings" ADD COLUMN "source_checked_against" "enum_listings_source_checked_against";
  ALTER TABLE "_listings_v" ADD COLUMN "version_source_checked_on" timestamp(3) with time zone;
  ALTER TABLE "_listings_v" ADD COLUMN "version_source_checked_against" "enum__listings_v_version_source_checked_against";
  ALTER TABLE "listings_evidence" ADD CONSTRAINT "listings_evidence_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_listings_v_version_evidence" ADD CONSTRAINT "_listings_v_version_evidence_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_listings_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "listings_evidence_order_idx" ON "listings_evidence" USING btree ("_order");
  CREATE INDEX "listings_evidence_parent_id_idx" ON "listings_evidence" USING btree ("_parent_id");
  CREATE INDEX "_listings_v_version_evidence_order_idx" ON "_listings_v_version_evidence" USING btree ("_order");
  CREATE INDEX "_listings_v_version_evidence_parent_id_idx" ON "_listings_v_version_evidence" USING btree ("_parent_id");`)
}

// Added by hand: the collected Source checks compare the enum, so Postgres can't change its type
// while they exist. Drop them first and put them back after.
export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "listings_evidence" CASCADE;
  DROP TABLE "_listings_v_version_evidence" CASCADE;
  ALTER TABLE "listings" DROP CONSTRAINT "listings_collected_source_check";
  ALTER TABLE "_listings_v" DROP CONSTRAINT "_listings_v_collected_source_check";
  ALTER TABLE "listings" ALTER COLUMN "source_kind" SET DATA TYPE text;
  ALTER TABLE "listings" ALTER COLUMN "source_kind" SET DEFAULT 'hand-entered'::text;
  DROP TYPE "public"."enum_listings_source_kind";
  CREATE TYPE "public"."enum_listings_source_kind" AS ENUM('hand-entered', 'collected');
  ALTER TABLE "listings" ALTER COLUMN "source_kind" SET DEFAULT 'hand-entered'::"public"."enum_listings_source_kind";
  ALTER TABLE "listings" ALTER COLUMN "source_kind" SET DATA TYPE "public"."enum_listings_source_kind" USING "source_kind"::"public"."enum_listings_source_kind";
  ALTER TABLE "_listings_v" ALTER COLUMN "version_source_kind" SET DATA TYPE text;
  ALTER TABLE "_listings_v" ALTER COLUMN "version_source_kind" SET DEFAULT 'hand-entered'::text;
  DROP TYPE "public"."enum__listings_v_version_source_kind";
  CREATE TYPE "public"."enum__listings_v_version_source_kind" AS ENUM('hand-entered', 'collected');
  ALTER TABLE "_listings_v" ALTER COLUMN "version_source_kind" SET DEFAULT 'hand-entered'::"public"."enum__listings_v_version_source_kind";
  ALTER TABLE "_listings_v" ALTER COLUMN "version_source_kind" SET DATA TYPE "public"."enum__listings_v_version_source_kind" USING "version_source_kind"::"public"."enum__listings_v_version_source_kind";
  ALTER TABLE "listings" ADD CONSTRAINT "listings_collected_source_check" CHECK ("source_kind" IS DISTINCT FROM 'collected' OR (coalesce("source_collector", '') <> '' AND coalesce("source_source_id", '') <> '' AND coalesce("source_url", '') <> ''));
  ALTER TABLE "_listings_v" ADD CONSTRAINT "_listings_v_collected_source_check" CHECK ("version_source_kind" IS DISTINCT FROM 'collected' OR (coalesce("version_source_collector", '') <> '' AND coalesce("version_source_source_id", '') <> '' AND coalesce("version_source_url", '') <> ''));
  ALTER TABLE "listings" DROP COLUMN "source_checked_on";
  ALTER TABLE "listings" DROP COLUMN "source_checked_against";
  ALTER TABLE "_listings_v" DROP COLUMN "version_source_checked_on";
  ALTER TABLE "_listings_v" DROP COLUMN "version_source_checked_against";
  DROP TYPE "public"."enum_listings_evidence_rule";
  DROP TYPE "public"."enum_listings_source_checked_against";
  DROP TYPE "public"."enum__listings_v_version_evidence_rule";
  DROP TYPE "public"."enum__listings_v_version_source_checked_against";`)
}
