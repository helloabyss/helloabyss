import { z } from "zod";

/**
 * Structured outputs accept a JSON Schema subset. We send a relaxed schema
 * (constraints like minLength stripped, every object closed) and then
 * validate the response against the full Zod schema ourselves.
 */
const DROP = new Set(["minLength", "maxLength", "minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum", "minItems", "maxItems", "pattern", "default", "format", "$schema"]);

function relax(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(relax);
  if (!node || typeof node !== "object") return node;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
    if (DROP.has(k)) continue;
    out[k] = relax(v);
  }
  if (out.type === "object") {
    out.additionalProperties = false;
    const props = Object.keys((out.properties as Record<string, unknown>) ?? {});
    out.required = props;
  }
  return out;
}

export function outputSchema(schema: z.ZodType): Record<string, unknown> {
  return relax(z.toJSONSchema(schema, { io: "output", unrepresentable: "any" })) as Record<string, unknown>;
}
