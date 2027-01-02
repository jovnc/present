import { type FlagName, type NumberName, withinTurn } from "@present/figure";
import { Bold, Italic, type LucideIcon, Underline } from "lucide-react";

import type { CommandName } from "@/features/commands/commands";

type Control = { section: "style" | "text" | "arrange" } & (
  | { kind: "switch"; name: FlagName }
  | { kind: "button"; name: FlagName & CommandName; Icon: LucideIcon }
  | { kind: "number"; name: NumberName; unit: "degrees"; tidy: (value: number) => number }
);

export const CONTROLS = [
  { section: "style", kind: "switch", name: "solid" },
  { section: "style", kind: "switch", name: "dashed" },
  { section: "text", kind: "button", name: "bold", Icon: Bold },
  { section: "text", kind: "button", name: "italic", Icon: Italic },
  { section: "text", kind: "button", name: "underline", Icon: Underline },
  { section: "arrange", kind: "number", name: "rotation", unit: "degrees", tidy: withinTurn },
] as const satisfies readonly Control[];
