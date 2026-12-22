import { z } from "zod";

/** JSON Schema advertised to MCP clients (`tools/list`) for a tool's input. */
export function toolInputJsonSchema(schema: z.ZodTypeAny): Record<string, unknown> {
  return z.toJSONSchema(schema, {
    target: "draft-7",
    io: "input",
    override: ({ zodSchema, jsonSchema }) => {
      // With `io: "input"`, zod 4 leaves `additionalProperties` out for plain
      // objects, because it strips unknown keys instead of refusing them. Keep
      // announcing `false`: it tells the assistant which arguments exist.
      const def = zodSchema._zod.def;
      if (def.type === "object" && !def.catchall) jsonSchema.additionalProperties = false;
    },
  });
}
