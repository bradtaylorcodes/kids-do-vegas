import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_problem_reports_reason" AS ENUM('closed', 'wrong-time', 'wrong-price', 'other');
  CREATE TYPE "public"."enum_problem_reports_status" AS ENUM('open', 'resolved', 'dismissed');
  CREATE TABLE "problem_reports" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"reason" "enum_problem_reports_reason" NOT NULL,
  	"message" varchar NOT NULL,
  	"email" varchar,
  	"status" "enum_problem_reports_status" DEFAULT 'open' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "problem_reports_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"resources_id" integer,
  	"events_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "problem_reports_id" integer;
  ALTER TABLE "problem_reports_rels" ADD CONSTRAINT "problem_reports_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."problem_reports"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "problem_reports_rels" ADD CONSTRAINT "problem_reports_rels_resources_fk" FOREIGN KEY ("resources_id") REFERENCES "public"."resources"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "problem_reports_rels" ADD CONSTRAINT "problem_reports_rels_events_fk" FOREIGN KEY ("events_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "problem_reports_updated_at_idx" ON "problem_reports" USING btree ("updated_at");
  CREATE INDEX "problem_reports_created_at_idx" ON "problem_reports" USING btree ("created_at");
  CREATE INDEX "problem_reports_rels_order_idx" ON "problem_reports_rels" USING btree ("order");
  CREATE INDEX "problem_reports_rels_parent_idx" ON "problem_reports_rels" USING btree ("parent_id");
  CREATE INDEX "problem_reports_rels_path_idx" ON "problem_reports_rels" USING btree ("path");
  CREATE INDEX "problem_reports_rels_resources_id_idx" ON "problem_reports_rels" USING btree ("resources_id");
  CREATE INDEX "problem_reports_rels_events_id_idx" ON "problem_reports_rels" USING btree ("events_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_problem_reports_fk" FOREIGN KEY ("problem_reports_id") REFERENCES "public"."problem_reports"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_problem_reports_id_idx" ON "payload_locked_documents_rels" USING btree ("problem_reports_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "problem_reports" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "problem_reports_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "problem_reports" CASCADE;
  DROP TABLE "problem_reports_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_problem_reports_fk";
  
  DROP INDEX "payload_locked_documents_rels_problem_reports_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "problem_reports_id";
  DROP TYPE "public"."enum_problem_reports_reason";
  DROP TYPE "public"."enum_problem_reports_status";`)
}
