import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_listings_evidence_rule" ADD VALUE 'editor-decided';
  ALTER TYPE "public"."enum__listings_v_version_evidence_rule" ADD VALUE 'editor-decided';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "listings_evidence" ALTER COLUMN "rule" SET DATA TYPE text;
  DROP TYPE "public"."enum_listings_evidence_rule";
  CREATE TYPE "public"."enum_listings_evidence_rule" AS ENUM('free-unless-fee-stated', 'all-ages-unless-stated', 'splash-pad-season');
  ALTER TABLE "listings_evidence" ALTER COLUMN "rule" SET DATA TYPE "public"."enum_listings_evidence_rule" USING "rule"::"public"."enum_listings_evidence_rule";
  ALTER TABLE "_listings_v_version_evidence" ALTER COLUMN "rule" SET DATA TYPE text;
  DROP TYPE "public"."enum__listings_v_version_evidence_rule";
  CREATE TYPE "public"."enum__listings_v_version_evidence_rule" AS ENUM('free-unless-fee-stated', 'all-ages-unless-stated', 'splash-pad-season');
  ALTER TABLE "_listings_v_version_evidence" ALTER COLUMN "rule" SET DATA TYPE "public"."enum__listings_v_version_evidence_rule" USING "rule"::"public"."enum__listings_v_version_evidence_rule";`)
}
