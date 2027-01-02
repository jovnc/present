import type { Style } from "@present/figure";
import { Bold, Italic, type LucideIcon, Underline } from "lucide-react";

import type { CommandName } from "@/features/commands/commands";

export type Flag = {
  [Name in keyof Style]-?: true extends Style[Name] ? Name : never;
}[keyof Style];

export const TEXT_STYLES: readonly { name: CommandName & Flag; Icon: LucideIcon }[] = [
  { name: "bold", Icon: Bold },
  { name: "italic", Icon: Italic },
  { name: "underline", Icon: Underline },
];
