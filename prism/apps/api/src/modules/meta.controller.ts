import { Controller, Get, Inject } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { ENGINE_VERSION, ruleCatalogue } from "@prism/pedagogy-engine";
import { CLAUDE_MODELS } from "@prism/ai";
import { Public } from "../common/auth.guard";
import { Ctx, type RequestContext } from "../common/context";
import { TenantDb } from "../common/tenant-db";

/** Features that exist only as visible placeholders in Phase 1. The web app renders these as banners. */
export const STUBS = [
  { feature: "SAML 2.0 SSO", phase: 2, note: "OIDC (code + PKCE) is implemented; SAML is not." },
  { feature: "SCIM provisioning", phase: 2, note: "Users are created by tenant admins in Phase 1." },
  { feature: "SCORM 2004 / cmi5 / LTI 1.3", phase: 2, note: "SCORM 1.2 and the hosted player are implemented." },
  { feature: "Real-time multiplayer editing", phase: 2, note: "Optimistic concurrency (expected_head) prevents lost updates; no live presence yet." },
  { feature: "Scenario simulator", phase: 2, note: "" },
  { feature: "Spaced-repetition delivery", phase: 2, note: "Schedules are authored and scored (P9) but not yet delivered to learners." },
  { feature: "HRIS sync, cohorts, A/B tests", phase: 2, note: "" },
  { feature: "Kirkpatrick L3–L4, ROI, KPI integrations", phase: 3, note: "Contract baselines are stored for later impact measurement." },
  { feature: "Semantic search (pgvector embeddings)", phase: 3, note: "Column exists; no embedding provider is configured." },
  { feature: "Benchmark Graph", phase: 3, note: "Consent table exists, default opted-out; no data leaves a tenant." },
  { feature: "AI narration, avatars, localization", phase: 3, note: "" },
  { feature: "Durable job queue (BullMQ/Redis)", phase: 2, note: "Pathway generation runs in-process in Phase 1." },
];

@ApiTags("meta")
@Controller()
export class MetaController {
  constructor(@Inject(TenantDb) private tdb: TenantDb) {}

  @Public()
  @Get("health")
  @ApiOperation({ summary: "Liveness" })
  health() {
    return { ok: true };
  }

  @Get("meta")
  @ApiOperation({ summary: "AI provider mode, engine version, rule catalogue, my permissions and the stub list" })
  meta(@Ctx() ctx: RequestContext) {
    const ai = this.tdb.ai(ctx);
    return {
      ai: { mode: ai.mode, isDemo: ai.isDemo, models: ai.mode === "claude" ? CLAUDE_MODELS : { all: "deterministic-v1 (offline demo provider)" } },
      pedagogyEngine: { version: ENGINE_VERSION, rules: ruleCatalogue() },
      permissions: ctx.permissions,
      roles: ctx.roles,
      stubs: STUBS,
    };
  }
}
