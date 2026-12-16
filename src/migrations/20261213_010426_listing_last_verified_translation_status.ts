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
