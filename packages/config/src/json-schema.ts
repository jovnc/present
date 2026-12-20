import { z } from "zod";

import { configSchema } from "./parse";

export function configJsonSchema() {
  return z.toJSONSchema(configSchema, { io: "input", target: "draft-07" });
}
