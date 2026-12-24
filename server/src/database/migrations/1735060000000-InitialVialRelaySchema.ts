import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialVialRelaySchema1735060000000 implements MigrationInterface {
  name = 'InitialVialRelaySchema1735060000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`);

    await queryRunner.query(`
      CREATE TYPE "user_role_enum" AS ENUM ('NETWORK_ADMIN', 'PHARMACIST')
    `);
    await queryRunner.query(`
      CREATE TYPE "drug_category_enum" AS ENUM ('ANTIVENOM', 'IMMUNOGLOBULIN', 'ANTITOXIN', 'OTHER')
    `);
    await queryRunner.query(`
      CREATE TYPE "loan_status_enum" AS ENUM (
        'REQUESTED',
        'ACCEPTED',
        'REJECTED',
        'IN_TRANSIT',
        'OUTSTANDING',
        'SETTLED',
        'CANCELLED'
      )
    `);
    await queryRunner.query(`
      CREATE TYPE "loan_urgency_enum" AS ENUM ('CRITICAL', 'HIGH', 'ROUTINE')
    `);

    await queryRunner.query(`
      CREATE TABLE "hospitals" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" varchar(160) NOT NULL,
        "license_no" varchar(64) NOT NULL,
        "city" varchar(80) NOT NULL,
        "address" varchar(255) NOT NULL,
        "lat" double precision NOT NULL,
        "lng" double precision NOT NULL,
        "phone" varchar(32) NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_hospitals_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_hospitals_license_no" UNIQUE ("license_no")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "full_name" varchar(120) NOT NULL,
        "email" varchar(160) NOT NULL,
        "password_hash" varchar(255) NOT NULL,
        "refresh_token_hash" varchar(255),
        "role" "user_role_enum" NOT NULL DEFAULT 'PHARMACIST',
        "hospital_id" uuid,
        "is_active" boolean NOT NULL DEFAULT true,
        "last_login_at" timestamptz,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_users_email" UNIQUE ("email"),
        CONSTRAINT "CHK_users_role_hospital" CHECK ("role" = 'NETWORK_ADMIN' OR "hospital_id" IS NOT NULL),
        CONSTRAINT "FK_users_hospital" FOREIGN KEY ("hospital_id") REFERENCES "hospitals"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "drugs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "code" varchar(32) NOT NULL,
        "generic_name" varchar(160) NOT NULL,
        "category" "drug_category_enum" NOT NULL,
        "storage_temp" varchar(40) NOT NULL,
        "unit_label" varchar(32) NOT NULL DEFAULT 'vial',
        "description" text,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_drugs_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_drugs_code" UNIQUE ("code"),
        CONSTRAINT "UQ_drugs_generic_name" UNIQUE ("generic_name")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "biologic_batches" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "drug_id" uuid NOT NULL,
        "hospital_id" uuid NOT NULL,
        "lot_number" varchar(64) NOT NULL,
        "expiry_date" date NOT NULL,
        "units_available" int NOT NULL DEFAULT 0,
        "units_reserved" int NOT NULL DEFAULT 0,
        "storage_bay" varchar(64),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_biologic_batches_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_batches_drug_lot_hospital" UNIQUE ("drug_id", "lot_number", "hospital_id"),
        CONSTRAINT "CHK_batches_non_negative_stock" CHECK ("units_available" >= 0 AND "units_reserved" >= 0),
        CONSTRAINT "FK_batches_drug" FOREIGN KEY ("drug_id") REFERENCES "drugs"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
        CONSTRAINT "FK_batches_hospital" FOREIGN KEY ("hospital_id") REFERENCES "hospitals"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_batches_drug_expiry" ON "biologic_batches" ("drug_id", "expiry_date")
    `);

    await queryRunner.query(`
      CREATE TABLE "emergency_loans" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "ref_code" varchar(24) NOT NULL,
        "borrower_hospital_id" uuid NOT NULL,
        "lender_hospital_id" uuid NOT NULL,
        "source_batch_id" uuid NOT NULL,
        "requested_by_id" uuid NOT NULL,
        "approved_by_id" uuid,
        "units" int NOT NULL,
        "status" "loan_status_enum" NOT NULL DEFAULT 'REQUESTED',
        "urgency" "loan_urgency_enum" NOT NULL DEFAULT 'HIGH',
        "clinical_note" text,
        "rejection_reason" text,
        "due_date" timestamptz NOT NULL,
        "requested_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "accepted_at" timestamptz,
        "dispatched_at" timestamptz,
        "received_at" timestamptz,
        "settled_at" timestamptz,
        "cancelled_at" timestamptz,
        "rejected_at" timestamptz,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_emergency_loans_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_loans_ref_code" UNIQUE ("ref_code"),
        CONSTRAINT "CHK_loans_distinct_hospitals" CHECK ("borrower_hospital_id" <> "lender_hospital_id"),
        CONSTRAINT "CHK_loans_positive_units" CHECK ("units" > 0),
        CONSTRAINT "FK_loans_borrower_hospital" FOREIGN KEY ("borrower_hospital_id") REFERENCES "hospitals"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
        CONSTRAINT "FK_loans_lender_hospital" FOREIGN KEY ("lender_hospital_id") REFERENCES "hospitals"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
        CONSTRAINT "FK_loans_source_batch" FOREIGN KEY ("source_batch_id") REFERENCES "biologic_batches"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
        CONSTRAINT "FK_loans_requested_by" FOREIGN KEY ("requested_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
        CONSTRAINT "FK_loans_approved_by" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_loans_borrower_status" ON "emergency_loans" ("borrower_hospital_id", "status")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_loans_lender_status" ON "emergency_loans" ("lender_hospital_id", "status")
    `);

    await queryRunner.query(`
      CREATE TABLE "loan_settlements" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "loan_id" uuid NOT NULL,
        "replacement_batch_id" uuid,
        "replacement_lot" varchar(64) NOT NULL,
        "replacement_expiry" date NOT NULL,
        "units_returned" int NOT NULL,
        "submitted_by_id" uuid NOT NULL,
        "received_by_id" uuid,
        "notes" text,
        "settled_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_loan_settlements_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_settlements_loan_id" UNIQUE ("loan_id"),
        CONSTRAINT "CHK_settlements_positive_units" CHECK ("units_returned" > 0),
        CONSTRAINT "FK_settlements_loan" FOREIGN KEY ("loan_id") REFERENCES "emergency_loans"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
        CONSTRAINT "FK_settlements_replacement_batch" FOREIGN KEY ("replacement_batch_id") REFERENCES "biologic_batches"("id") ON DELETE SET NULL ON UPDATE NO ACTION,
        CONSTRAINT "FK_settlements_submitted_by" FOREIGN KEY ("submitted_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
        CONSTRAINT "FK_settlements_received_by" FOREIGN KEY ("received_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "audit_logs" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "actor_id" uuid,
        "actor_role" varchar(32) NOT NULL,
        "actor_hospital_id" uuid,
        "action" varchar(64) NOT NULL,
        "entity_type" varchar(64) NOT NULL,
        "entity_id" varchar(64) NOT NULL,
        "metadata" jsonb NOT NULL DEFAULT '{}'::jsonb,
        "ip" varchar(64),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_audit_logs_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_audit_logs_actor" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_audit_logs_entity" ON "audit_logs" ("entity_type", "entity_id")
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_audit_logs_created_at" ON "audit_logs" ("created_at")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_audit_logs_created_at"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_audit_logs_entity"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "audit_logs"`);

    await queryRunner.query(`DROP TABLE IF EXISTS "loan_settlements"`);

    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_loans_lender_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_loans_borrower_status"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "emergency_loans"`);

    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_batches_drug_expiry"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "biologic_batches"`);

    await queryRunner.query(`DROP TABLE IF EXISTS "drugs"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "users"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "hospitals"`);

    await queryRunner.query(`DROP TYPE IF EXISTS "loan_urgency_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "loan_status_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "drug_category_enum"`);
    await queryRunner.query(`DROP TYPE IF EXISTS "user_role_enum"`);
  }
}
