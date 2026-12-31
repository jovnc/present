import { resolve } from "node:path";
import { parseArgs } from "node:util";

import { createJiti } from "jiti";

const { values } = parseArgs({
  options: {
    days: { type: "string", default: "90" },
    top: { type: "string", default: "10" },
  },
});
const days = Number(values.days);
const top = Number(values.top);
if (![days, top].every((value) => Number.isInteger(value) && value > 0 && value < 100_000)) {
  console.error("Usage: node scripts/architecture/main.ts [--days 90] [--top 10]");
  process.exit(1);
}

const { report } = await createJiti(import.meta.url).import<typeof import("./report")>("./report");
console.log(report(resolve(import.meta.dirname, "../.."), days, top));
