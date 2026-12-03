import { Body, Controller, Get, HttpCode, Inject, Param, Post, Query, Res, UnauthorizedException } from "@nestjs/common";
import { ApiBody, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import bcrypt from "bcryptjs";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import * as oidc from "openid-client";
import { schema, tenantBySlug, withTenant } from "@prism/db";
import { Public, signToken } from "../common/auth.guard";
import { Ctx, type RequestContext } from "../common/context";
import { badRequest, parse } from "../common/errors";
import { permissionsFor, type Role } from "../common/permissions";
import { TenantDb } from "../common/tenant-db";
import { CONFIG, type AppConfig } from "../common/tokens";

const DUMMY_HASH = bcrypt.hashSync("prism-timing-equaliser", 10);
const LoginBody = z.object({ tenant: z.string().min(1), email: z.email(), password: z.string().min(1) });

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(@Inject(TenantDb) private tdb: TenantDb, @Inject(CONFIG) private config: AppConfig) {}

  private async issue(tenant: { id: string; slug: string; name: string }, userId: string) {
    return withTenant(this.tdb.db, tenant.id, async (tx) => {
      const [user] = await tx.select().from(schema.users).where(eq(schema.users.id, userId));
      const roles = (await tx.select({ role: schema.userRoles.role }).from(schema.userRoles).where(eq(schema.userRoles.userId, userId))).map((r) => r.role as Role);
      const token = await signToken(this.config, { sub: userId, tid: tenant.id, tslug: tenant.slug, roles });
      await tx.insert(schema.auditLog).values({ tenantId: tenant.id, actorId: userId, action: "auth.login", subjectType: "user", subjectId: userId, details: {} });
      return { token, user: { id: user!.id, name: user!.name, email: user!.email, roles }, tenant: { id: tenant.id, slug: tenant.slug, name: tenant.name } };
    });
  }

  @Public()
  @Post("login")
  @HttpCode(200)
  @ApiOperation({ summary: "Email + password login within a tenant" })
  @ApiBody({ schema: z.toJSONSchema(LoginBody) as object })
  async login(@Body() body: unknown) {
    const b = parse(LoginBody, body);
    const tenant = await tenantBySlug(this.tdb.db, b.tenant);
    const fail = () => new UnauthorizedException("invalid credentials");
    if (!tenant) {
      await bcrypt.compare(b.password, DUMMY_HASH); // equalise timing for unknown tenants
      throw fail();
    }
    const user = await withTenant(this.tdb.db, tenant.id, async (tx) =>
      (await tx.select().from(schema.users).where(and(eq(schema.users.email, b.email.toLowerCase()), eq(schema.users.status, "active"))))[0],
    );
    if (!user?.passwordHash || !(await bcrypt.compare(b.password, user.passwordHash))) throw fail();
    return this.issue(tenant, user.id);
  }

  @Get("me")
  @ApiOperation({ summary: "Current user, roles and effective permissions" })
  async me(@Ctx() ctx: RequestContext) {
    return this.tdb.run(ctx, async (tx) => {
      const [user] = await tx.select({ id: schema.users.id, name: schema.users.name, email: schema.users.email }).from(schema.users).where(eq(schema.users.id, ctx.userId));
      const [tenant] = await tx.select({ id: schema.tenants.id, slug: schema.tenants.slug, name: schema.tenants.name, settings: schema.tenants.settings, demo: schema.tenants.demo }).from(schema.tenants);
      return { user, tenant, roles: ctx.roles, permissions: permissionsFor(ctx.roles) };
    });
  }

  // ------------------------------------------------------------------ OIDC
  // Authorization Code + PKCE via openid-client. Configured per deployment (env) in Phase 1;
  // per-tenant IdP settings arrive with SAML/SCIM in Phase 2. NOT verified against a live IdP
  // in this repository's test suite — see README "What is stubbed".
  private pending = new Map<string, { verifier: string; tenant: string; expires: number }>();

  @Public()
  @Get("oidc/:tenant/start")
  @ApiOperation({ summary: "Begin OIDC login (redirects to the IdP)" })
  async oidcStart(@Param("tenant") tenantSlug: string, @Res() res: Response) {
    const cfg = this.config.oidc;
    if (!cfg) throw badRequest("OIDC is not configured for this deployment");
    const issuer = await oidc.discovery(new URL(cfg.issuer), cfg.clientId, cfg.clientSecret);
    const verifier = oidc.randomPKCECodeVerifier();
    const state = oidc.randomState();
    this.pending.set(state, { verifier, tenant: tenantSlug, expires: Date.now() + 10 * 60_000 });
    const url = oidc.buildAuthorizationUrl(issuer, {
      redirect_uri: cfg.redirectUri, scope: "openid email profile", state,
      code_challenge: await oidc.calculatePKCECodeChallenge(verifier), code_challenge_method: "S256",
    });
    res.redirect(url.href);
  }

  @Public()
  @Get("oidc/callback")
  @ApiOperation({ summary: "OIDC redirect target; links the IdP subject to an existing user by verified email" })
  async oidcCallback(@Query("state") state: string, @Res() res: Response, @Query() q: Record<string, string>) {
    const cfg = this.config.oidc;
    const p = this.pending.get(state);
    this.pending.delete(state);
    if (!cfg || !p || p.expires < Date.now()) throw new UnauthorizedException("invalid OIDC state");
    const issuer = await oidc.discovery(new URL(cfg.issuer), cfg.clientId, cfg.clientSecret);
    const current = new URL(`${cfg.redirectUri}?${new URLSearchParams(q)}`);
    const tokens = await oidc.authorizationCodeGrant(issuer, current, { pkceCodeVerifier: p.verifier, expectedState: state });
    const claims = tokens.claims();
    if (!claims?.email || claims.email_verified === false) throw new UnauthorizedException("IdP did not return a verified email");
    const tenant = await tenantBySlug(this.tdb.db, p.tenant);
    if (!tenant) throw new UnauthorizedException("unknown tenant");
    const user = await withTenant(this.tdb.db, tenant.id, async (tx) => {
      const [u] = await tx.select().from(schema.users).where(eq(schema.users.email, String(claims.email).toLowerCase()));
      if (u && !u.oidcSub) await tx.update(schema.users).set({ oidcSub: claims.sub }).where(eq(schema.users.id, u.id));
      return u && (!u.oidcSub || u.oidcSub === claims.sub) ? u : undefined;
    });
    if (!user) throw new UnauthorizedException("no PRISM account for this identity (provisioning is via admin or SCIM)");
    const session = await this.issue(tenant, user.id);
    res.redirect(`${this.config.webOrigin}/auth/complete#token=${encodeURIComponent(session.token)}`);
  }
}
