CREATE TYPE "public"."approval_status" AS ENUM('pending', 'approved', 'rejected', 'withdrawn');--> statement-breakpoint
CREATE TYPE "public"."approval_subject" AS ENUM('contract', 'genome_merge', 'asset');--> statement-breakpoint
CREATE TYPE "public"."contract_status" AS ENUM('draft', 'diagnosing', 'proposed', 'signed', 'not_training', 'archived');--> statement-breakpoint
CREATE TYPE "public"."kpi_direction" AS ENUM('decrease', 'increase');--> statement-breakpoint
CREATE TYPE "public"."lo_kind" AS ENUM('micro_lesson', 'assessment');--> statement-breakpoint
CREATE TYPE "public"."lo_status" AS ENUM('draft', 'needs_review', 'in_review', 'approved', 'published');--> statement-breakpoint
CREATE TYPE "public"."publication_kind" AS ENUM('scorm12', 'hosted');--> statement-breakpoint
CREATE TYPE "public"."prism_role" AS ENUM('super_admin', 'tenant_admin', 'designer', 'sme', 'manager', 'learner', 'executive');--> statement-breakpoint
CREATE TABLE "ai_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"task" text NOT NULL,
	"task_class" text NOT NULL,
	"prompt_id" text NOT NULL,
	"prompt_version" integer NOT NULL,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"input_hash" text NOT NULL,
	"input" jsonb,
	"output" jsonb,
	"input_tokens" integer,
	"output_tokens" integer,
	"latency_ms" integer NOT NULL,
	"status" text NOT NULL,
	"error" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "approvals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"subject_type" "approval_subject" NOT NULL,
	"subject_id" uuid NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" "approval_status" DEFAULT 'pending' NOT NULL,
	"requested_by" uuid NOT NULL,
	"decided_by" uuid,
	"decided_at" timestamp with time zone,
	"comment" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"actor_id" uuid,
	"action" text NOT NULL,
	"subject_type" text NOT NULL,
	"subject_id" text,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "benchmark_consents" (
	"tenant_id" uuid PRIMARY KEY NOT NULL,
	"opted_in" boolean DEFAULT false NOT NULL,
	"scope" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"decided_by" uuid,
	"decided_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "diagnosis_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"contract_id" uuid NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"provider" text NOT NULL,
	"bem_state" jsonb NOT NULL,
	"current_question" jsonb,
	"outcome" jsonb,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	CONSTRAINT "diagnosis_sessions_id_tenant_id_unique" UNIQUE("id","tenant_id")
);
--> statement-breakpoint
CREATE TABLE "diagnosis_turns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"question" jsonb NOT NULL,
	"answer" text NOT NULL,
	"option_index" integer,
	"state_after" jsonb NOT NULL,
	"ai_run_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "diagnosis_turns_session_id_seq_unique" UNIQUE("session_id","seq")
);
--> statement-breakpoint
CREATE TABLE "enrollments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"publication_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"status" text DEFAULT 'enrolled' NOT NULL,
	"enrolled_at" timestamp with time zone DEFAULT now() NOT NULL,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	CONSTRAINT "enrollments_publication_id_user_id_unique" UNIQUE("publication_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "genome_branches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"genome_id" uuid NOT NULL,
	"name" text NOT NULL,
	"head_commit_id" uuid NOT NULL,
	"is_protected" boolean DEFAULT false NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "genome_branches_genome_id_name_unique" UNIQUE("genome_id","name")
);
--> statement-breakpoint
CREATE TABLE "genome_commits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"genome_id" uuid NOT NULL,
	"snapshot_hash" text NOT NULL,
	"parent_ids" uuid[] DEFAULT '{}'::uuid[] NOT NULL,
	"author_id" uuid NOT NULL,
	"message" text NOT NULL,
	"ai_run_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "genome_commits_id_tenant_id_unique" UNIQUE("id","tenant_id")
);
--> statement-breakpoint
CREATE TABLE "genome_node_registry" (
	"tenant_id" uuid NOT NULL,
	"genome_id" uuid NOT NULL,
	"stable_id" text NOT NULL,
	"first_commit_id" uuid NOT NULL,
	"embedding" vector(1024),
	CONSTRAINT "genome_node_registry_genome_id_stable_id_pk" PRIMARY KEY("genome_id","stable_id")
);
--> statement-breakpoint
CREATE TABLE "genome_snapshots" (
	"tenant_id" uuid NOT NULL,
	"hash" text NOT NULL,
	"content" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "genome_snapshots_tenant_id_hash_pk" PRIMARY KEY("tenant_id","hash")
);
--> statement-breakpoint
CREATE TABLE "genomes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"contract_id" uuid NOT NULL,
	"title" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "genomes_contract_id_unique" UNIQUE("contract_id"),
	CONSTRAINT "genomes_id_tenant_id_unique" UNIQUE("id","tenant_id")
);
--> statement-breakpoint
CREATE TABLE "kpi_series" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"contract_id" uuid NOT NULL,
	"observed_at" date NOT NULL,
	"value" numeric NOT NULL,
	"source" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "learning_objects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"pathway_id" uuid NOT NULL,
	"kind" "lo_kind" NOT NULL,
	"title" text NOT NULL,
	"position" integer NOT NULL,
	"current_version" integer DEFAULT 1 NOT NULL,
	"status" "lo_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learning_objects_id_tenant_id_unique" UNIQUE("id","tenant_id")
);
--> statement-breakpoint
CREATE TABLE "lo_node_links" (
	"tenant_id" uuid NOT NULL,
	"lo_id" uuid NOT NULL,
	"genome_id" uuid NOT NULL,
	"stable_id" text NOT NULL,
	CONSTRAINT "lo_node_links_lo_id_stable_id_pk" PRIMARY KEY("lo_id","stable_id")
);
--> statement-breakpoint
CREATE TABLE "lo_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"lo_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"content" jsonb NOT NULL,
	"source" text NOT NULL,
	"ai_run_id" uuid,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lo_versions_lo_id_version_unique" UNIQUE("lo_id","version"),
	CONSTRAINT "lo_versions_id_tenant_id_unique" UNIQUE("id","tenant_id")
);
--> statement-breakpoint
CREATE TABLE "outcome_contracts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"title" text NOT NULL,
	"kpi_name" text NOT NULL,
	"kpi_unit" text NOT NULL,
	"kpi_direction" "kpi_direction" NOT NULL,
	"baseline" numeric NOT NULL,
	"target" numeric NOT NULL,
	"deadline" date NOT NULL,
	"audience" text NOT NULL,
	"audience_size" integer,
	"business_context" text DEFAULT '' NOT NULL,
	"constraints" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" "contract_status" DEFAULT 'draft' NOT NULL,
	"recommended_intervention" text,
	"diagnosis_summary" jsonb,
	"created_by" uuid NOT NULL,
	"signed_by" uuid,
	"signed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "outcome_contracts_id_tenant_id_unique" UNIQUE("id","tenant_id")
);
--> statement-breakpoint
CREATE TABLE "pathways" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"contract_id" uuid NOT NULL,
	"genome_id" uuid NOT NULL,
	"built_from_commit_id" uuid NOT NULL,
	"title" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pathways_id_tenant_id_unique" UNIQUE("id","tenant_id")
);
--> statement-breakpoint
CREATE TABLE "pedagogy_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"lo_version_id" uuid NOT NULL,
	"engine_version" text NOT NULL,
	"overall_score" numeric NOT NULL,
	"passed" boolean NOT NULL,
	"results" jsonb NOT NULL,
	"revision_round" integer DEFAULT 0 NOT NULL,
	"applied_fixes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "publications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"pathway_id" uuid NOT NULL,
	"kind" "publication_kind" NOT NULL,
	"token" text NOT NULL,
	"snapshot" jsonb NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "publications_token_unique" UNIQUE("token"),
	CONSTRAINT "publications_id_tenant_id_unique" UNIQUE("id","tenant_id")
);
--> statement-breakpoint
CREATE TABLE "target_behaviors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"contract_id" uuid NOT NULL,
	"description" text NOT NULL,
	"metric" text,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tenants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"settings" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"data_region" text DEFAULT 'us' NOT NULL,
	"demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tenants_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "user_roles" (
	"tenant_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" "prism_role" NOT NULL,
	CONSTRAINT "user_roles_user_id_role_pk" PRIMARY KEY("user_id","role")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"password_hash" text,
	"oidc_sub" text,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_tenant_id_email_unique" UNIQUE("tenant_id","email"),
	CONSTRAINT "users_id_tenant_id_unique" UNIQUE("id","tenant_id")
);
--> statement-breakpoint
CREATE TABLE "xapi_statements" (
	"id" uuid PRIMARY KEY NOT NULL,
	"tenant_id" uuid NOT NULL,
	"enrollment_id" uuid,
	"user_id" uuid,
	"verb" text NOT NULL,
	"object_id" text NOT NULL,
	"genome_stable_id" text,
	"item_id" text,
	"success" boolean,
	"score_scaled" numeric,
	"statement" jsonb NOT NULL,
	"timestamp" timestamp with time zone NOT NULL,
	"stored_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ai_runs" ADD CONSTRAINT "ai_runs_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "approvals" ADD CONSTRAINT "approvals_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "benchmark_consents" ADD CONSTRAINT "benchmark_consents_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diagnosis_sessions" ADD CONSTRAINT "diagnosis_sessions_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diagnosis_sessions" ADD CONSTRAINT "diagnosis_sessions_contract_id_tenant_id_outcome_contracts_id_tenant_id_fk" FOREIGN KEY ("contract_id","tenant_id") REFERENCES "public"."outcome_contracts"("id","tenant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diagnosis_turns" ADD CONSTRAINT "diagnosis_turns_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diagnosis_turns" ADD CONSTRAINT "diagnosis_turns_session_id_tenant_id_diagnosis_sessions_id_tenant_id_fk" FOREIGN KEY ("session_id","tenant_id") REFERENCES "public"."diagnosis_sessions"("id","tenant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_publication_id_tenant_id_publications_id_tenant_id_fk" FOREIGN KEY ("publication_id","tenant_id") REFERENCES "public"."publications"("id","tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_user_id_tenant_id_users_id_tenant_id_fk" FOREIGN KEY ("user_id","tenant_id") REFERENCES "public"."users"("id","tenant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genome_branches" ADD CONSTRAINT "genome_branches_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genome_branches" ADD CONSTRAINT "genome_branches_genome_id_tenant_id_genomes_id_tenant_id_fk" FOREIGN KEY ("genome_id","tenant_id") REFERENCES "public"."genomes"("id","tenant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genome_branches" ADD CONSTRAINT "genome_branches_head_commit_id_tenant_id_genome_commits_id_tenant_id_fk" FOREIGN KEY ("head_commit_id","tenant_id") REFERENCES "public"."genome_commits"("id","tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genome_commits" ADD CONSTRAINT "genome_commits_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genome_commits" ADD CONSTRAINT "genome_commits_genome_id_tenant_id_genomes_id_tenant_id_fk" FOREIGN KEY ("genome_id","tenant_id") REFERENCES "public"."genomes"("id","tenant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genome_commits" ADD CONSTRAINT "genome_commits_tenant_id_snapshot_hash_genome_snapshots_tenant_id_hash_fk" FOREIGN KEY ("tenant_id","snapshot_hash") REFERENCES "public"."genome_snapshots"("tenant_id","hash") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genome_node_registry" ADD CONSTRAINT "genome_node_registry_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genome_node_registry" ADD CONSTRAINT "genome_node_registry_genome_id_tenant_id_genomes_id_tenant_id_fk" FOREIGN KEY ("genome_id","tenant_id") REFERENCES "public"."genomes"("id","tenant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genome_snapshots" ADD CONSTRAINT "genome_snapshots_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genomes" ADD CONSTRAINT "genomes_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "genomes" ADD CONSTRAINT "genomes_contract_id_tenant_id_outcome_contracts_id_tenant_id_fk" FOREIGN KEY ("contract_id","tenant_id") REFERENCES "public"."outcome_contracts"("id","tenant_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kpi_series" ADD CONSTRAINT "kpi_series_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "kpi_series" ADD CONSTRAINT "kpi_series_contract_id_tenant_id_outcome_contracts_id_tenant_id_fk" FOREIGN KEY ("contract_id","tenant_id") REFERENCES "public"."outcome_contracts"("id","tenant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_objects" ADD CONSTRAINT "learning_objects_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_objects" ADD CONSTRAINT "learning_objects_pathway_id_tenant_id_pathways_id_tenant_id_fk" FOREIGN KEY ("pathway_id","tenant_id") REFERENCES "public"."pathways"("id","tenant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lo_node_links" ADD CONSTRAINT "lo_node_links_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lo_node_links" ADD CONSTRAINT "lo_node_links_lo_id_tenant_id_learning_objects_id_tenant_id_fk" FOREIGN KEY ("lo_id","tenant_id") REFERENCES "public"."learning_objects"("id","tenant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lo_node_links" ADD CONSTRAINT "lo_node_links_genome_id_stable_id_genome_node_registry_genome_id_stable_id_fk" FOREIGN KEY ("genome_id","stable_id") REFERENCES "public"."genome_node_registry"("genome_id","stable_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lo_versions" ADD CONSTRAINT "lo_versions_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lo_versions" ADD CONSTRAINT "lo_versions_lo_id_tenant_id_learning_objects_id_tenant_id_fk" FOREIGN KEY ("lo_id","tenant_id") REFERENCES "public"."learning_objects"("id","tenant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "outcome_contracts" ADD CONSTRAINT "outcome_contracts_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pathways" ADD CONSTRAINT "pathways_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pathways" ADD CONSTRAINT "pathways_contract_id_tenant_id_outcome_contracts_id_tenant_id_fk" FOREIGN KEY ("contract_id","tenant_id") REFERENCES "public"."outcome_contracts"("id","tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pathways" ADD CONSTRAINT "pathways_genome_id_tenant_id_genomes_id_tenant_id_fk" FOREIGN KEY ("genome_id","tenant_id") REFERENCES "public"."genomes"("id","tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pathways" ADD CONSTRAINT "pathways_built_from_commit_id_tenant_id_genome_commits_id_tenant_id_fk" FOREIGN KEY ("built_from_commit_id","tenant_id") REFERENCES "public"."genome_commits"("id","tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedagogy_reports" ADD CONSTRAINT "pedagogy_reports_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pedagogy_reports" ADD CONSTRAINT "pedagogy_reports_lo_version_id_tenant_id_lo_versions_id_tenant_id_fk" FOREIGN KEY ("lo_version_id","tenant_id") REFERENCES "public"."lo_versions"("id","tenant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "publications" ADD CONSTRAINT "publications_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "publications" ADD CONSTRAINT "publications_pathway_id_tenant_id_pathways_id_tenant_id_fk" FOREIGN KEY ("pathway_id","tenant_id") REFERENCES "public"."pathways"("id","tenant_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "target_behaviors" ADD CONSTRAINT "target_behaviors_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "target_behaviors" ADD CONSTRAINT "target_behaviors_contract_id_tenant_id_outcome_contracts_id_tenant_id_fk" FOREIGN KEY ("contract_id","tenant_id") REFERENCES "public"."outcome_contracts"("id","tenant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_tenant_id_users_id_tenant_id_fk" FOREIGN KEY ("user_id","tenant_id") REFERENCES "public"."users"("id","tenant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "xapi_statements" ADD CONSTRAINT "xapi_statements_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "approvals_tenant_id_status_index" ON "approvals" USING btree ("tenant_id","status");--> statement-breakpoint
CREATE INDEX "audit_log_tenant_id_created_at_index" ON "audit_log" USING btree ("tenant_id","created_at");--> statement-breakpoint
CREATE INDEX "genome_commits_genome_id_index" ON "genome_commits" USING btree ("genome_id");--> statement-breakpoint
CREATE INDEX "outcome_contracts_tenant_id_status_index" ON "outcome_contracts" USING btree ("tenant_id","status");--> statement-breakpoint
CREATE INDEX "xapi_statements_tenant_id_verb_index" ON "xapi_statements" USING btree ("tenant_id","verb");--> statement-breakpoint
CREATE INDEX "xapi_statements_enrollment_id_index" ON "xapi_statements" USING btree ("enrollment_id");--> statement-breakpoint
CREATE INDEX "xapi_statements_tenant_id_genome_stable_id_index" ON "xapi_statements" USING btree ("tenant_id","genome_stable_id");