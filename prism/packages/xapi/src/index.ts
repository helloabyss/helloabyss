/**
 * xAPI 1.0.3 statement builder and validator (subset used by PRISM).
 * Spec: https://github.com/adlnet/xAPI-Spec (Data Model, Part Two).
 *
 * Actors are identified by an opaque `account` (tenant home page + user id),
 * never by email, so statements carry no direct PII.
 */
import { randomUUID } from "node:crypto";
import { z } from "zod";

export const XAPI_VERSION = "1.0.3";

export const VERBS = {
  experienced: "http://adlnet.gov/expapi/verbs/experienced",
  answered: "http://adlnet.gov/expapi/verbs/answered",
  completed: "http://adlnet.gov/expapi/verbs/completed",
  passed: "http://adlnet.gov/expapi/verbs/passed",
  failed: "http://adlnet.gov/expapi/verbs/failed",
  initialized: "http://adlnet.gov/expapi/verbs/initialized",
} as const;
export type VerbName = keyof typeof VERBS;

export const ACTIVITY_TYPES = {
  course: "http://adlnet.gov/expapi/activities/course",
  lesson: "http://adlnet.gov/expapi/activities/lesson",
  assessment: "http://adlnet.gov/expapi/activities/assessment",
  question: "http://adlnet.gov/expapi/activities/cmi.interaction",
} as const;

/** PRISM context-extension IRIs. The base is configurable per deployment. */
export const extensionIris = (base: string) => ({
  genomeNode: `${base}/ext/genome-node`,
  outcomeContract: `${base}/ext/outcome-contract`,
  bloomLevel: `${base}/ext/bloom-level`,
});

const Iri = z.string().regex(/^[a-z][a-z0-9+.-]*:\/\/\S+$/i, "must be an absolute IRI");
const LangMap = z.record(z.string(), z.string()).refine((m) => Object.keys(m).length > 0, "language map must not be empty");

export const Agent = z
  .object({
    objectType: z.literal("Agent").optional(),
    name: z.string().optional(),
    mbox: z.string().regex(/^mailto:/).optional(),
    mbox_sha1sum: z.string().optional(),
    openid: Iri.optional(),
    account: z.object({ homePage: Iri, name: z.string().min(1) }).optional(),
  })
  .refine((a) => [a.mbox, a.mbox_sha1sum, a.openid, a.account].filter(Boolean).length === 1, {
    message: "an Agent must have exactly one inverse functional identifier",
  });

export const Statement = z.object({
  id: z.uuid(),
  version: z.literal(XAPI_VERSION),
  actor: Agent,
  verb: z.object({ id: Iri, display: LangMap }),
  object: z.object({
    objectType: z.literal("Activity"),
    id: Iri,
    definition: z
      .object({
        type: Iri.optional(),
        name: LangMap.optional(),
        interactionType: z.enum(["choice", "true-false", "fill-in", "other"]).optional(),
        correctResponsesPattern: z.array(z.string()).optional(),
        choices: z.array(z.object({ id: z.string(), description: LangMap })).optional(),
      })
      .optional(),
  }),
  result: z
    .object({
      score: z
        .object({ scaled: z.number().min(-1).max(1).optional(), raw: z.number().optional(), min: z.number().optional(), max: z.number().optional() })
        .refine((s) => s.raw === undefined || ((s.min === undefined || s.raw >= s.min) && (s.max === undefined || s.raw <= s.max)), "raw must lie between min and max")
        .optional(),
      success: z.boolean().optional(),
      completion: z.boolean().optional(),
      response: z.string().optional(),
      duration: z.string().regex(/^P(?!$)(\d+Y)?(\d+M)?(\d+W)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+(\.\d+)?S)?)?$/).optional(),
    })
    .optional(),
  context: z
    .object({
      registration: z.uuid().optional(),
      platform: z.string().optional(),
      contextActivities: z
        .object({ parent: z.array(z.object({ id: Iri, objectType: z.literal("Activity").optional() })).optional() })
        .optional(),
      extensions: z.record(Iri, z.unknown()).optional(),
    })
    .optional(),
  timestamp: z.iso.datetime({ offset: true }),
});
export type Statement = z.infer<typeof Statement>;

export interface StatementInput {
  base: string; // e.g. https://prism.example/t/northline
  userId: string;
  verb: VerbName;
  activity: { path: string; type: keyof typeof ACTIVITY_TYPES; name: string };
  parentPath?: string;
  registration?: string;
  genomeNodeId?: string;
  contractId?: string;
  bloomLevel?: string;
  result?: Statement["result"];
  choices?: { id: string; text: string }[];
  correctChoiceId?: string;
  timestamp?: Date;
}

export function buildStatement(i: StatementInput): Statement {
  const ext = extensionIris(i.base);
  const extensions: Record<string, unknown> = {};
  if (i.genomeNodeId) extensions[ext.genomeNode] = i.genomeNodeId;
  if (i.contractId) extensions[ext.outcomeContract] = i.contractId;
  if (i.bloomLevel) extensions[ext.bloomLevel] = i.bloomLevel;

  const isQuestion = i.activity.type === "question";
  const statement: Statement = {
    id: randomUUID(),
    version: XAPI_VERSION,
    actor: { objectType: "Agent", account: { homePage: i.base, name: i.userId } },
    verb: { id: VERBS[i.verb], display: { "en-US": i.verb } },
    object: {
      objectType: "Activity",
      id: `${i.base}/activities/${i.activity.path}`,
      definition: {
        type: ACTIVITY_TYPES[i.activity.type],
        name: { "en-US": i.activity.name },
        ...(isQuestion && i.choices
          ? {
              interactionType: "choice" as const,
              choices: i.choices.map((c) => ({ id: c.id, description: { "en-US": c.text } })),
              ...(i.correctChoiceId ? { correctResponsesPattern: [i.correctChoiceId] } : {}),
            }
          : {}),
      },
    },
    ...(i.result ? { result: i.result } : {}),
    context: {
      platform: "PRISM",
      ...(i.registration ? { registration: i.registration } : {}),
      ...(i.parentPath ? { contextActivities: { parent: [{ id: `${i.base}/activities/${i.parentPath}`, objectType: "Activity" as const }] } } : {}),
      ...(Object.keys(extensions).length ? { extensions } : {}),
    },
    timestamp: (i.timestamp ?? new Date()).toISOString(),
  };
  return Statement.parse(statement);
}

export function validateStatement(s: unknown): { ok: true; statement: Statement } | { ok: false; errors: string[] } {
  const r = Statement.safeParse(s);
  return r.success ? { ok: true, statement: r.data } : { ok: false, errors: r.error.issues.map((x) => `${x.path.join(".")}: ${x.message}`) };
}
