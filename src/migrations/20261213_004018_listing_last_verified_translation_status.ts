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

  // Existing hand-entered Listings were last verified the day they were created: noon UTC on
  // their Las Vegas creation date, as src/fields/lastVerified.ts stores it.
  for (const table of ['resources', 'events']) {
    await db.execute(sql`
    UPDATE ${sql.identifier(table)}
      SET "last_verified" = (("created_at" AT TIME ZONE 'America/Los_Angeles')::date + time '12:00') AT TIME ZONE 'UTC'
      WHERE "source_kind" = 'hand-entered';
    UPDATE ${sql.identifier(`_${table}_v`)} AS version
      SET "version_last_verified" = listing."last_verified"
      FROM ${sql.identifier(table)} AS listing
      WHERE version."parent_id" = listing."id" AND version."version_source_kind" = 'hand-entered';`)
  }
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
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
