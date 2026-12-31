import type { Alignment } from "@present/figure";
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceBetween,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalSpaceBetween,
  type LucideIcon,
} from "lucide-react";

import type { CommandName } from "@/features/commands/commands";

export const ALIGNMENTS: readonly (Alignment & { name: CommandName; Icon: LucideIcon })[] = [
  { name: "alignLeft", axis: "x", share: -0.5, Icon: AlignStartVertical },
  { name: "centreAcross", axis: "x", share: 0, Icon: AlignCenterVertical },
  { name: "alignRight", axis: "x", share: 0.5, Icon: AlignEndVertical },
  { name: "alignTop", axis: "y", share: -0.5, Icon: AlignStartHorizontal },
  { name: "centreDown", axis: "y", share: 0, Icon: AlignCenterHorizontal },
  { name: "alignBottom", axis: "y", share: 0.5, Icon: AlignEndHorizontal },
];

export const SPREADS: readonly { name: CommandName; Icon: LucideIcon }[] = [
  { name: "spreadAcross", Icon: AlignHorizontalSpaceBetween },
  { name: "spreadDown", Icon: AlignVerticalSpaceBetween },
];
