import { Body, Controller, Get, Inject, Param, ParseUUIDPipe, Post, Res } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import { randomBytes } from "node:crypto";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { schema } from "@prism/db";
import type { LearningAsset } from "@prism/pedagogy-engine";
import { buildScormPackage } from "@prism/scorm";
import { buildStatement } from "@prism/xapi";
import { Can } from "../common/auth.guard";
import { Ctx, type RequestContext } from "../common/context";
import { conflict, must, notFound, parse } from "../common/errors";
import { TenantDb } from "../common/tenant-db";
import { CONFIG, type AppConfig } from "../common/tokens";

export interface PublicationSnapshot {
  title: string;
  contract_id: string;
  pass_mark: number;
  assets: { lo_id: string; version: number; content: LearningAsset }[];
}

@ApiTags("implementation — publish & deliver")
@Controller()
export class PublicationsController {
  constructor(@Inject(TenantDb) private tdb: TenantDb, @Inject(CONFIG) private config: AppConfig) {}

  @Post("pathways/:id/publications")
  @Can("publication:create")
  @ApiOperation({ summary: "Publish a pathway (all assets must be SME-approved). kind: hosted | scorm12" })
  publish(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string, @Body() body: unknown) {
    const b = parse(z.object({ kind: z.enum(["hosted", "scorm12"]) }), body);
    return this.tdb.run(ctx, async (tx) => {
      const [p] = await tx.select().from(schema.pathways).where(eq(schema.pathways.id, id));
      const pathway = must(p, "pathway");
      if (pathway.status.startsWith("generating")) throw conflict("pathway is still generating");
      const los = await tx.select().from(schema.learningObjects).where(eq(schema.learningObjects.pathwayId, id)).orderBy(asc(schema.learningObjects.position));
      const notApproved = los.filter((l) => l.status !== "approved" && l.status !== "published");
      if (!los.length || notApproved.length) throw conflict("every asset must be approved before publishing", { not_approved: notApproved.map((l) => ({ id: l.id, title: l.title, status: l.status })) });
      const versions = await tx.select().from(schema.loVersions).where(inArray(schema.loVersions.loId, los.map((l) => l.id)));
      const snapshot: PublicationSnapshot = {
        title: pathway.title, contract_id: pathway.contractId, pass_mark: 0.8,
        assets: los.map((l) => ({ lo_id: l.id, version: l.currentVersion, content: versions.find((v) => v.loId === l.id && v.version === l.currentVersion)!.content as LearningAsset })),
      };
      const [pub] = await tx.insert(schema.publications).values({ tenantId: ctx.tenantId, pathwayId: id, kind: b.kind, token: randomBytes(18).toString("base64url"), snapshot, createdBy: ctx.userId }).returning();
      await tx.update(schema.learningObjects).set({ status: "published" }).where(eq(schema.learningObjects.pathwayId, id));
      await tx.update(schema.pathways).set({ status: "published" }).where(eq(schema.pathways.id, id));
      await this.tdb.audit(tx, ctx, "publication.create", "pathway", id, { publication: pub!.id, kind: b.kind });
      return pub;
    });
  }

  @Get("publications")
  @Can("publication:view")
  @ApiOperation({ summary: "List publications" })
  list(@Ctx() ctx: RequestContext) {
    return this.tdb.run(ctx, (tx) =>
      tx.select({ id: schema.publications.id, kind: schema.publications.kind, token: schema.publications.token, pathwayId: schema.publications.pathwayId, createdAt: schema.publications.createdAt, revokedAt: schema.publications.revokedAt, title: schema.pathways.title })
        .from(schema.publications).innerJoin(schema.pathways, eq(schema.pathways.id, schema.publications.pathwayId)).orderBy(desc(schema.publications.createdAt)),
    );
  }

  @Get("publications/:id/scorm.zip")
  @Can("publication:view")
  @ApiOperation({ summary: "Download the SCORM 1.2 package for a publication" })
  async scorm(@Ctx() ctx: RequestContext, @Param("id", ParseUUIDPipe) id: string, @Res() res: Response) {
    const pub = await this.tdb.run(ctx, async (tx) => must((await tx.select().from(schema.publications).where(eq(schema.publications.id, id)))[0], "publication"));
    const snap = pub.snapshot as PublicationSnapshot;
    const zip = await buildScormPackage({ identifier: pub.id, title: snap.title, assets: snap.assets.map((a) => a.content), passMark: snap.pass_mark });
    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", `attachment; filename="prism-${pub.id.slice(0, 8)}-scorm12.zip"`);
    res.send(zip);
  }

  // ------------------------------------------------------------------ hosted player (learner)
  private xapiBase(slug: string) {
    return `${this.config.apiPublicUrl}/xapi/t/${slug}`;
  }

  @Get("player/:token")
  @Can("player:use")
  @ApiOperation({ summary: "Open a hosted publication; enrols the current user (the enrolment id is the xAPI registration)" })
  open(@Ctx() ctx: RequestContext, @Param("token") token: string) {
    return this.tdb.run(ctx, async (tx) => {
      const [pub] = await tx.select().from(schema.publications).where(eq(schema.publications.token, token));
      if (!pub || pub.revokedAt || pub.kind !== "hosted") throw notFound("publication");
      let [enr] = await tx.select().from(schema.enrollments).where(and(eq(schema.enrollments.publicationId, pub.id), eq(schema.enrollments.userId, ctx.userId)));
      if (!enr) [enr] = await tx.insert(schema.enrollments).values({ tenantId: ctx.tenantId, publicationId: pub.id, userId: ctx.userId }).returning();
      const snap = pub.snapshot as PublicationSnapshot;
      // Strip answer keys and feedback? No — formative feedback is shown immediately, by design (P7).
      return { publication: { id: pub.id, title: snap.title, pass_mark: snap.pass_mark }, enrollment: enr, assets: snap.assets };
    });
  }

  @Post("player/:token/events")
  @Can("player:use")
  @ApiOperation({ summary: "Record learner events. The server builds and validates the xAPI statements and scores answers itself" })
  events(@Ctx() ctx: RequestContext, @Param("token") token: string, @Body() body: unknown) {
    const Event = z.discriminatedUnion("type", [
      z.object({ type: z.literal("experienced"), asset_index: z.number().int().min(0) }),
      z.object({ type: z.literal("answered"), asset_index: z.number().int().min(0), item_id: z.string(), option_index: z.number().int().min(0) }),
      z.object({ type: z.literal("completed") }),
    ]);
    const b = parse(z.object({ events: z.array(Event).min(1).max(50) }), body);
    return this.tdb.run(ctx, async (tx) => {
      const [pub] = await tx.select().from(schema.publications).where(eq(schema.publications.token, token));
      if (!pub || pub.revokedAt) throw notFound("publication");
      const [enr] = await tx.select().from(schema.enrollments).where(and(eq(schema.enrollments.publicationId, pub.id), eq(schema.enrollments.userId, ctx.userId)));
      if (!enr) throw conflict("open the publication first");
      const snap = pub.snapshot as PublicationSnapshot;
      const base = this.xapiBase(ctx.tenantSlug);
      const coursePath = `publication/${pub.id}`;
      const rows: (typeof schema.xapiStatements.$inferInsert)[] = [];
      let result: unknown = null;

      for (const e of b.events) {
        if (e.type === "experienced") {
          const a = snap.assets[e.asset_index];
          if (!a) throw conflict("asset_index out of range");
          const s = buildStatement({ base, userId: ctx.userId, verb: "experienced", activity: { path: `${coursePath}/asset/${a.lo_id}`, type: a.content.kind === "assessment" ? "assessment" : "lesson", name: a.content.title }, parentPath: coursePath, registration: enr.id, contractId: snap.contract_id, genomeNodeId: a.content.node_ids[0] });
          rows.push({ id: s.id, tenantId: ctx.tenantId, enrollmentId: enr.id, userId: ctx.userId, verb: "experienced", objectId: s.object.id, genomeStableId: a.content.node_ids[0], statement: s, timestamp: new Date(s.timestamp) });
        } else if (e.type === "answered") {
          const a = snap.assets[e.asset_index];
          const items = !a ? [] : a.content.kind === "assessment" ? a.content.items : a.content.blocks.flatMap((x) => (x.type === "question" ? [x.item] : []));
          const item = items.find((i) => i.id === e.item_id);
          const opt = item?.options[e.option_index];
          if (!a || !item || !opt) throw conflict("unknown item or option");
          const correctIdx = item.options.findIndex((o) => o.correct);
          const s = buildStatement({
            base, userId: ctx.userId, verb: "answered",
            activity: { path: `${coursePath}/asset/${a.lo_id}/item/${item.id}`, type: "question", name: item.stem.slice(0, 120) },
            parentPath: `${coursePath}/asset/${a.lo_id}`, registration: enr.id, contractId: snap.contract_id, genomeNodeId: item.node_id, bloomLevel: item.bloom_level,
            choices: item.options.map((o, i) => ({ id: `o${i}`, text: o.text })), correctChoiceId: `o${correctIdx}`,
            result: { response: `o${e.option_index}`, success: opt.correct, score: { scaled: opt.correct ? 1 : 0, raw: opt.correct ? 1 : 0, min: 0, max: 1 } },
          });
          rows.push({ id: s.id, tenantId: ctx.tenantId, enrollmentId: enr.id, userId: ctx.userId, verb: "answered", objectId: s.object.id, genomeStableId: item.node_id, itemId: item.id, success: opt.correct, scoreScaled: opt.correct ? 1 : 0, statement: s, timestamp: new Date(s.timestamp) });
        } else {
          // Score = first-attempt correctness across all items in the publication.
          const prior = await tx.select({ itemId: schema.xapiStatements.itemId, success: schema.xapiStatements.success, ts: schema.xapiStatements.timestamp })
            .from(schema.xapiStatements).where(and(eq(schema.xapiStatements.enrollmentId, enr.id), eq(schema.xapiStatements.verb, "answered"))).orderBy(asc(schema.xapiStatements.timestamp));
          const all = [...prior, ...rows.filter((r) => r.verb === "answered").map((r) => ({ itemId: r.itemId!, success: r.success!, ts: r.timestamp }))];
          const first = new Map<string, boolean>();
          for (const p of all) if (p.itemId && !first.has(p.itemId)) first.set(p.itemId, !!p.success);
          const total = snap.assets.reduce((n, a) => n + (a.content.kind === "assessment" ? a.content.items.length : a.content.blocks.filter((x) => x.type === "question").length), 0);
          const correct = [...first.values()].filter(Boolean).length;
          const scaled = total ? correct / total : 1;
          const passed = scaled >= snap.pass_mark;
          for (const verb of ["completed", passed ? "passed" : "failed"] as const) {
            const s = buildStatement({ base, userId: ctx.userId, verb, activity: { path: coursePath, type: "course", name: snap.title }, registration: enr.id, contractId: snap.contract_id, result: { completion: true, success: passed, score: { scaled: Math.round(scaled * 1000) / 1000, raw: correct, min: 0, max: total } } });
            rows.push({ id: s.id, tenantId: ctx.tenantId, enrollmentId: enr.id, userId: ctx.userId, verb, objectId: s.object.id, success: passed, scoreScaled: scaled, statement: s, timestamp: new Date(s.timestamp) });
          }
          await tx.update(schema.enrollments).set({ status: "completed", completedAt: new Date() }).where(eq(schema.enrollments.id, enr.id));
          result = { correct, total, scaled, passed };
        }
      }
      if (enr.status === "enrolled") await tx.update(schema.enrollments).set({ status: "in_progress", startedAt: new Date() }).where(and(eq(schema.enrollments.id, enr.id), eq(schema.enrollments.status, "enrolled")));
      if (rows.length) await tx.insert(schema.xapiStatements).values(rows);
      return { stored: rows.length, result };
    });
  }

  @Get("player")
  @Can("player:use")
  @ApiOperation({ summary: "My enrolments and available hosted publications" })
  mine(@Ctx() ctx: RequestContext) {
    return this.tdb.run(ctx, async (tx) => {
      const pubs = await tx.select({ id: schema.publications.id, token: schema.publications.token, title: schema.pathways.title, createdAt: schema.publications.createdAt })
        .from(schema.publications).innerJoin(schema.pathways, eq(schema.pathways.id, schema.publications.pathwayId))
        .where(and(eq(schema.publications.kind, "hosted"), sql`${schema.publications.revokedAt} is null`)).orderBy(desc(schema.publications.createdAt));
      const enr = await tx.select().from(schema.enrollments).where(eq(schema.enrollments.userId, ctx.userId));
      return pubs.map((p) => ({ ...p, enrollment: enr.find((e) => e.publicationId === p.id) ?? null }));
    });
  }
}
