import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "areas" ADD CONSTRAINT "areas_slug_format" CHECK ("areas"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
  ALTER TABLE "categories" ADD CONSTRAINT "categories_slug_format" CHECK ("categories"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "areas" DROP CONSTRAINT "areas_slug_format";
  ALTER TABLE "categories" DROP CONSTRAINT "categories_slug_format";`)
}
