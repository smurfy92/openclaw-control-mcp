import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { toolInputJsonSchema } from "../src/jsonSchema.js";
import { buildAllTools } from "./helpers/all-tools.js";

const reference = JSON.parse(
  readFileSync(new URL("./fixtures/tool-schemas-0.8.6.json", import.meta.url), "utf8"),
) as Record<string, unknown>;

describe("tool schemas", () => {
  it("tool schemas match the 0.8.6 reference", () => {
    const actual = Object.fromEntries(
      buildAllTools().map((t) => [t.name, JSON.parse(JSON.stringify(toolInputJsonSchema(t.inputSchema)))]),
    );
    expect(actual).toEqual(reference);
  });
});
