import { expect, it } from "vitest";

import { configJsonSchema } from "./json-schema";

it("keeps schema.json in step with the config's schema", async () => {
  await expect(`${JSON.stringify(configJsonSchema(), null, 2)}\n`).toMatchFileSnapshot(
    "../schema.json",
  );
});
