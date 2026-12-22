import type { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";

/** JSON Schema advertised to MCP clients (`tools/list`) for a tool's input. */
export function toolInputJsonSchema(schema: z.ZodTypeAny): Record<string, unknown> {
  return zodToJsonSchema(schema, { target: "jsonSchema7" });
}
