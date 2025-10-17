-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'OPERATOR');

-- CreateEnum
CREATE TYPE "ConnectionStatus" AS ENUM ('PENDING', 'CONNECTED', 'DISCONNECTED', 'ERROR');

-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'ERROR');

-- CreateEnum
CREATE TYPE "StreamType" AS ENUM ('INGEST', 'PUBLISH');

-- CreateEnum
CREATE TYPE "StreamStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "RouteType" AS ENUM ('ABR', 'TRANSMUX');

-- CreateEnum
CREATE TYPE "RouteMode" AS ENUM ('PULL', 'PUSH');

-- CreateEnum
CREATE TYPE "EntityType" AS ENUM ('SERVER', 'APPLICATION', 'STREAM', 'ROUTE', 'INGEST_CONFIG', 'CREDENTIALS', 'USER');

-- CreateEnum
CREATE TYPE "AuditAction" AS ENUM ('CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT');

-- CreateEnum
CREATE TYPE "SyncStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'SUCCESS', 'FAILED', 'ROLLED_BACK');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "username" VARCHAR(50) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'OPERATOR',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "servers" (
    "id" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "hostname" VARCHAR(255) NOT NULL,
    "port" INTEGER NOT NULL,
    "credentials_encrypted" TEXT NOT NULL,
    "connection_status" "ConnectionStatus" NOT NULL DEFAULT 'PENDING',
    "last_health_check" TIMESTAMP(3),
    "health_check_error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "servers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "applications" (
    "id" TEXT NOT NULL,
    "server_id" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "status" "ApplicationStatus" NOT NULL DEFAULT 'INACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "streams" (
    "id" TEXT NOT NULL,
    "application_id" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "type" "StreamType" NOT NULL,
    "status" "StreamStatus" NOT NULL DEFAULT 'INACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "streams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "routes" (
    "id" TEXT NOT NULL,
    "stream_id" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "type" "RouteType" NOT NULL,
    "mode" "RouteMode",
    "source_url" TEXT,
    "source_stream" VARCHAR(100),
    "output_format" VARCHAR(50),
    "bitrate_kbps" INTEGER,
    "resolution" VARCHAR(20),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "routes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ingest_configurations" (
    "id" TEXT NOT NULL,
    "stream_id" TEXT NOT NULL,
    "protocol" VARCHAR(20) NOT NULL,
    "port" INTEGER,
    "mount_point" VARCHAR(255),
    "require_auth" BOOLEAN NOT NULL DEFAULT false,
    "allowed_ip_addresses" TEXT,

    CONSTRAINT "ingest_configurations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "publishing_credentials" (
    "id" TEXT NOT NULL,
    "stream_id" TEXT NOT NULL,
    "username_encrypted" TEXT NOT NULL,
    "password_encrypted" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "publishing_credentials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "entity_type" "EntityType" NOT NULL,
    "entity_id" TEXT NOT NULL,
    "action" "AuditAction" NOT NULL,
    "changes_before" JSONB,
    "changes_after" JSONB,
    "ip_address" VARCHAR(45),
    "user_agent" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nimble_configs" (
    "id" TEXT NOT NULL,
    "server_id" TEXT NOT NULL,
    "rules_conf" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "nimble_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nimble_config_backups" (
    "id" TEXT NOT NULL,
    "server_id" TEXT NOT NULL,
    "rules_conf" JSONB NOT NULL,
    "version" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "nimble_config_backups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nimble_sync_logs" (
    "id" TEXT NOT NULL,
    "server_id" TEXT NOT NULL,
    "action" VARCHAR(50) NOT NULL,
    "status" "SyncStatus" NOT NULL DEFAULT 'PENDING',
    "details" JSONB,
    "error" TEXT,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "nimble_sync_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "applications_server_id_idx" ON "applications"("server_id");

-- CreateIndex
CREATE INDEX "applications_status_idx" ON "applications"("status");

-- CreateIndex
CREATE UNIQUE INDEX "applications_server_id_name_key" ON "applications"("server_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "streams_application_id_name_key" ON "streams"("application_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "ingest_configurations_stream_id_key" ON "ingest_configurations"("stream_id");

-- CreateIndex
CREATE UNIQUE INDEX "publishing_credentials_stream_id_key" ON "publishing_credentials"("stream_id");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "audit_logs_user_id_idx" ON "audit_logs"("user_id");

-- CreateIndex
CREATE INDEX "audit_logs_timestamp_idx" ON "audit_logs"("timestamp");

-- CreateIndex
CREATE UNIQUE INDEX "nimble_configs_server_id_key" ON "nimble_configs"("server_id");

-- CreateIndex
CREATE INDEX "nimble_config_backups_server_id_idx" ON "nimble_config_backups"("server_id");

-- CreateIndex
CREATE INDEX "nimble_config_backups_version_idx" ON "nimble_config_backups"("version");

-- CreateIndex
CREATE INDEX "nimble_sync_logs_server_id_idx" ON "nimble_sync_logs"("server_id");

-- CreateIndex
CREATE INDEX "nimble_sync_logs_status_idx" ON "nimble_sync_logs"("status");

-- CreateIndex
CREATE INDEX "nimble_sync_logs_started_at_idx" ON "nimble_sync_logs"("started_at");

-- AddForeignKey
ALTER TABLE "applications" ADD CONSTRAINT "applications_server_id_fkey" FOREIGN KEY ("server_id") REFERENCES "servers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "streams" ADD CONSTRAINT "streams_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "routes" ADD CONSTRAINT "routes_stream_id_fkey" FOREIGN KEY ("stream_id") REFERENCES "streams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ingest_configurations" ADD CONSTRAINT "ingest_configurations_stream_id_fkey" FOREIGN KEY ("stream_id") REFERENCES "streams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publishing_credentials" ADD CONSTRAINT "publishing_credentials_stream_id_fkey" FOREIGN KEY ("stream_id") REFERENCES "streams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_log_server_fkey" FOREIGN KEY ("entity_id") REFERENCES "servers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_log_application_fkey" FOREIGN KEY ("entity_id") REFERENCES "applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_log_stream_fkey" FOREIGN KEY ("entity_id") REFERENCES "streams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_log_route_fkey" FOREIGN KEY ("entity_id") REFERENCES "routes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nimble_configs" ADD CONSTRAINT "nimble_configs_server_id_fkey" FOREIGN KEY ("server_id") REFERENCES "servers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nimble_config_backups" ADD CONSTRAINT "nimble_config_backups_server_id_fkey" FOREIGN KEY ("server_id") REFERENCES "servers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nimble_sync_logs" ADD CONSTRAINT "nimble_sync_logs_server_id_fkey" FOREIGN KEY ("server_id") REFERENCES "servers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

