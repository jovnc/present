import type { FlagName } from "@present/figure";
import { Bold, Italic, type LucideIcon, Underline } from "lucide-react";

import type { CommandName } from "@/features/commands/commands";

type Control = { section: "style" | "text" } & (
  | { kind: "switch"; name: FlagName }
  | { kind: "button"; name: FlagName & CommandName; Icon: LucideIcon }
);

export const CONTROLS = [
  { section: "style", kind: "switch", name: "solid" },
  { section: "style", kind: "switch", name: "dashed" },
  { section: "text", kind: "button", name: "bold", Icon: Bold },
  { section: "text", kind: "button", name: "italic", Icon: Italic },
  { section: "text", kind: "button", name: "underline", Icon: Underline },
] as const satisfies readonly Control[];
