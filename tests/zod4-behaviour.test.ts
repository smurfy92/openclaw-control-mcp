import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildAllTools } from "./helpers/all-tools.js";

const tools = new Map(buildAllTools().map((t) => [t.name, t]));

function parse(tool: string, args: unknown) {
  const t = tools.get(tool);
  if (!t) throw new Error(`tool ${tool} not found`);
  return t.inputSchema.safeParse(args);
}

describe("argument validation", () => {
  it("config_set refuses a missing value", () => {
    expect(parse("openclaw_config_set", { path: "a" }).success).toBe(false);
  });

  it.each([[null], [false], [0], [""]])("config_set accepts the falsy value %j", (value) => {
    const r = parse("openclaw_config_set", { path: "a", value });
    expect(r.success).toBe(true);
    expect((r.data as { value: unknown }).value).toBe(value);
  });

  it("passthrough keeps unknown keys", () => {
    const r = parse("openclaw_status", { extra: 1 });
    expect(r.data).toEqual({ extra: 1 });
  });

  it("integers above 2^53 are refused", () => {
    expect(parse("openclaw_cron_list", { offset: 10 }).success).toBe(true);
    expect(parse("openclaw_cron_list", { offset: 2 ** 60 }).success).toBe(false);
  });
});

describe("argument validation through the MCP server", () => {
  const home = mkdtempSync(join(tmpdir(), "openclaw-zod4-"));
  const client = new Client({ name: "test", version: "0" });

  beforeAll(async () => {
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: ["--import", "tsx", fileURLToPath(new URL("../src/index.ts", import.meta.url)), "--mock"],
        env: { PATH: process.env.PATH ?? "", HOME: home, OPENCLAW_CONTROL_HOME: home },
        stderr: "ignore",
      }),
    );
  }, 20_000);

  afterAll(async () => {
    await client.close();
    rmSync(home, { recursive: true, force: true });
  });

  it("validation error keeps its prefix and names the field", async () => {
    await expect(client.callTool({ name: "openclaw_send", arguments: {} })).rejects.toThrow(
      /^MCP error -\d+: invalid arguments for openclaw_send: [\s\S]*"to"/,
    );
  });
});
