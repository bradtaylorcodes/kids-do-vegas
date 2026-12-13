import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_resources_translation_status" AS ENUM('not-translated', 'automatic', 'edited');
  CREATE TYPE "public"."enum__resources_v_version_translation_status" AS ENUM('not-translated', 'automatic', 'edited');
  CREATE TYPE "public"."enum_events_translation_status" AS ENUM('not-translated', 'automatic', 'edited');
  CREATE TYPE "public"."enum__events_v_version_translation_status" AS ENUM('not-translated', 'automatic', 'edited');
  ALTER TABLE "resources" ADD COLUMN "last_verified" timestamp(3) with time zone;
  ALTER TABLE "resources" ADD COLUMN "translation_status" "enum_resources_translation_status" DEFAULT 'not-translated';
  ALTER TABLE "_resources_v" ADD COLUMN "version_last_verified" timestamp(3) with time zone;
  ALTER TABLE "_resources_v" ADD COLUMN "version_translation_status" "enum__resources_v_version_translation_status" DEFAULT 'not-translated';
  ALTER TABLE "events" ADD COLUMN "last_verified" timestamp(3) with time zone;
  ALTER TABLE "events" ADD COLUMN "translation_status" "enum_events_translation_status" DEFAULT 'not-translated';
  ALTER TABLE "_events_v" ADD COLUMN "version_last_verified" timestamp(3) with time zone;
  ALTER TABLE "_events_v" ADD COLUMN "version_translation_status" "enum__events_v_version_translation_status" DEFAULT 'not-translated';`)

  // Spanish text written before this migration came from the Editor, since there is no
  // automatic translation yet: those Listings, and their versions with Spanish, are Edited.
  const translatable = {
    resources: ['title', 'description', 'price_note', 'schedule'],
    events: ['title', 'description', 'price_note'],
  }
  for (const [table, columns] of Object.entries(translatable)) {
    const hasSpanish = (prefix: string) =>
      sql.raw(columns.map((column) => `coalesce("${prefix}${column}", '') <> ''`).join(' OR '))
    await db.execute(sql`
    UPDATE ${sql.identifier(table)} SET "translation_status" = 'edited'
      WHERE "id" IN (
        SELECT "_parent_id" FROM ${sql.identifier(`${table}_locales`)}
        WHERE "_locale" = 'es' AND (${hasSpanish('')})
      );
    UPDATE ${sql.identifier(`_${table}_v`)} SET "version_translation_status" = 'edited'
      WHERE "id" IN (
        SELECT "_parent_id" FROM ${sql.identifier(`_${table}_v_locales`)}
        WHERE "_locale" = 'es' AND (${hasSpanish('version_')})
      );`)
  }

  // Existing hand-entered Listings were last verified the day they were created: noon UTC on
  // their Las Vegas creation date, as src/fields/lastVerified.ts stores it. A version takes its
  // Listing's date, or its own creation date if its Listing is gone. The checks below then
  // require the date of every hand-entered Listing and version.
  const lasVegasNoon = (instant: string) =>
    sql.raw(`((${instant} AT TIME ZONE 'America/Los_Angeles')::date + time '12:00') AT TIME ZONE 'UTC'`)
  for (const table of ['resources', 'events']) {
    await db.execute(sql`
    UPDATE ${sql.identifier(table)}
      SET "last_verified" = ${lasVegasNoon('"created_at"')}
      WHERE "source_kind" = 'hand-entered';
    UPDATE ${sql.identifier(`_${table}_v`)} AS version
      SET "version_last_verified" = ${lasVegasNoon(
        `coalesce((SELECT listing."created_at" FROM "${table}" AS listing WHERE listing."id" = version."parent_id"), version."created_at")`,
      )}
      WHERE version."version_source_kind" = 'hand-entered';`)
  }

  await db.execute(sql`
  ALTER TABLE "resources" ADD CONSTRAINT "resources_last_verified_check" CHECK (coalesce("source_kind" = 'hand-entered', false) = ("last_verified" IS NOT NULL));
  ALTER TABLE "_resources_v" ADD CONSTRAINT "_resources_v_last_verified_check" CHECK (coalesce("version_source_kind" = 'hand-entered', false) = ("version_last_verified" IS NOT NULL));
  ALTER TABLE "events" ADD CONSTRAINT "events_last_verified_check" CHECK (coalesce("source_kind" = 'hand-entered', false) = ("last_verified" IS NOT NULL));
  ALTER TABLE "_events_v" ADD CONSTRAINT "_events_v_last_verified_check" CHECK (coalesce("version_source_kind" = 'hand-entered', false) = ("version_last_verified" IS NOT NULL));`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "resources" DROP CONSTRAINT "resources_last_verified_check";
  ALTER TABLE "_resources_v" DROP CONSTRAINT "_resources_v_last_verified_check";
  ALTER TABLE "events" DROP CONSTRAINT "events_last_verified_check";
  ALTER TABLE "_events_v" DROP CONSTRAINT "_events_v_last_verified_check";
  ALTER TABLE "resources" DROP COLUMN "last_verified";
  ALTER TABLE "resources" DROP COLUMN "translation_status";
  ALTER TABLE "_resources_v" DROP COLUMN "version_last_verified";
  ALTER TABLE "_resources_v" DROP COLUMN "version_translation_status";
  ALTER TABLE "events" DROP COLUMN "last_verified";
  ALTER TABLE "events" DROP COLUMN "translation_status";
  ALTER TABLE "_events_v" DROP COLUMN "version_last_verified";
  ALTER TABLE "_events_v" DROP COLUMN "version_translation_status";
  DROP TYPE "public"."enum_resources_translation_status";
  DROP TYPE "public"."enum__resources_v_version_translation_status";
  DROP TYPE "public"."enum_events_translation_status";
  DROP TYPE "public"."enum__events_v_version_translation_status";`)
}
