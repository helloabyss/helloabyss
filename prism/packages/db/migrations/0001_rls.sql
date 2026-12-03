-- PRISM tenant isolation, append-only logs and traceability guards.
-- Hand-written (drizzle-kit --custom). Statement breakpoints are required by the migrator.

CREATE OR REPLACE FUNCTION prism_current_tenant() RETURNS uuid
  LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('app.tenant_id', true), '')::uuid $$;
--> statement-breakpoint

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'users','user_roles','outcome_contracts','target_behaviors','diagnosis_sessions','diagnosis_turns',
    'genomes','genome_snapshots','genome_commits','genome_branches','genome_node_registry','approvals',
    'pathways','learning_objects','lo_node_links','lo_versions','pedagogy_reports','publications',
    'enrollments','xapi_statements','audit_log','ai_runs','benchmark_consents','kpi_series'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY tenant_isolation ON %I USING (tenant_id = prism_current_tenant()) WITH CHECK (tenant_id = prism_current_tenant())', t);
  END LOOP;
END $$;
--> statement-breakpoint

ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE tenants FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY tenant_self ON tenants USING (id = prism_current_tenant()) WITH CHECK (id = prism_current_tenant());
--> statement-breakpoint

-- Login needs to resolve a tenant by slug before a tenant context exists.
-- SECURITY DEFINER runs as the owner (BYPASSRLS) and returns only public fields.
CREATE OR REPLACE FUNCTION prism_tenant_by_slug(p_slug text)
  RETURNS TABLE (id uuid, slug text, name text, settings jsonb)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT t.id, t.slug, t.name, t.settings FROM tenants t WHERE t.slug = p_slug
$$;
--> statement-breakpoint

-- Audit log and AI-run log are append-only, even for the table owner.
CREATE OR REPLACE FUNCTION prism_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '% is append-only', TG_TABLE_NAME;
END $$;
--> statement-breakpoint
CREATE TRIGGER audit_log_append_only BEFORE UPDATE OR DELETE ON audit_log FOR EACH ROW EXECUTE FUNCTION prism_append_only();
--> statement-breakpoint
CREATE TRIGGER ai_runs_append_only BEFORE UPDATE OR DELETE ON ai_runs FOR EACH ROW EXECUTE FUNCTION prism_append_only();
--> statement-breakpoint

-- Genome commits and snapshots are immutable history.
CREATE TRIGGER genome_commits_immutable BEFORE UPDATE ON genome_commits FOR EACH ROW EXECUTE FUNCTION prism_append_only();
--> statement-breakpoint
CREATE TRIGGER genome_snapshots_immutable BEFORE UPDATE ON genome_snapshots FOR EACH ROW EXECUTE FUNCTION prism_append_only();
--> statement-breakpoint

-- Traceability: a learning object must link to at least one genome node by commit time.
CREATE OR REPLACE FUNCTION prism_lo_requires_node() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE target uuid;
BEGIN
  -- IF, not CASE: PL/pgSQL resolves record fields per statement, and NEW/OLD
  -- have different shapes on the two tables this trigger is attached to.
  IF TG_TABLE_NAME = 'learning_objects' THEN target := NEW.id; ELSE target := OLD.lo_id; END IF;
  IF EXISTS (SELECT 1 FROM learning_objects WHERE id = target)
     AND NOT EXISTS (SELECT 1 FROM lo_node_links WHERE lo_id = target) THEN
    RAISE EXCEPTION 'learning object % must trace to at least one genome node', target
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER lo_requires_node AFTER INSERT ON learning_objects
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION prism_lo_requires_node();
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER lo_link_removal AFTER DELETE ON lo_node_links
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION prism_lo_requires_node();
--> statement-breakpoint

-- Application role privileges (the role itself is created by scripts/setup-db.sh).
GRANT USAGE ON SCHEMA public TO prism_app;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO prism_app;
--> statement-breakpoint
REVOKE UPDATE, DELETE ON audit_log, ai_runs, xapi_statements, genome_commits, genome_snapshots FROM prism_app;
--> statement-breakpoint
REVOKE INSERT, UPDATE, DELETE ON tenants FROM prism_app;
--> statement-breakpoint
GRANT UPDATE (settings) ON tenants TO prism_app;
--> statement-breakpoint
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO prism_app;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION prism_tenant_by_slug(text) TO prism_app;
