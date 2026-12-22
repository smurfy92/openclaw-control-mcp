import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { toolInputJsonSchema } from "../src/jsonSchema.js";
import { buildAllTools } from "./helpers/all-tools.js";

const reference = JSON.parse(
  readFileSync(new URL("./fixtures/tool-schemas-0.8.6.json", import.meta.url), "utf8"),
) as Record<string, unknown>;

/**
 * Erases the differences between zod 3 and zod 4 output that the migration spec
 * accepts (R5) — and only those. Anything else must fail the comparison.
 */
function normalize(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(normalize);
  if (node === null || typeof node !== "object") return node;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(node)) out[key] = normalize(value);
  if (isEmptyObject(out.additionalProperties)) out.additionalProperties = true;
  if (out.type === "integer") {
    if (out.maximum === Number.MAX_SAFE_INTEGER) delete out.maximum;
    if (out.minimum === Number.MIN_SAFE_INTEGER) delete out.minimum;
  }
  if (JSON.stringify(out.propertyNames) === '{"type":"string"}') delete out.propertyNames;
  if (Array.isArray(out.required)) out.required = [...out.required].sort();
  return out;
}

function isEmptyObject(v: unknown): boolean {
  return typeof v === "object" && v !== null && !Array.isArray(v) && Object.keys(v).length === 0;
}

/** `$schema` is only dropped at the root: a nested one would be a real change. */
function normalizeTool(schema: unknown): unknown {
  const { $schema: _ignored, ...rest } = schema as Record<string, unknown>;
  return normalize(rest);
}

describe("tool schemas", () => {
  const actual = Object.fromEntries(
    buildAllTools().map((t) => [t.name, JSON.parse(JSON.stringify(toolInputJsonSchema(t.inputSchema))) as unknown]),
  );

  it("exposes the 143 tools of 0.8.6", () => {
    expect(Object.keys(actual)).toHaveLength(143);
    expect(Object.keys(actual).sort()).toEqual(Object.keys(reference).sort());
  });

  it("tool schemas match the 0.8.6 reference, except for the accepted differences", () => {
    const expected = Object.fromEntries(Object.entries(reference).map(([n, s]) => [n, normalizeTool(s)]));
    // Accepted on purpose: `value` is now required, a config write without a value is refused.
    (expected.openclaw_config_set as { required: string[] }).required = ["path", "value"];
    expect(Object.fromEntries(Object.entries(actual).map(([n, s]) => [n, normalizeTool(s)]))).toEqual(expected);
  });
});
