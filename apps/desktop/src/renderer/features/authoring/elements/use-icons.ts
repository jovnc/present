import { findIcons } from "@present/figure";
import { useMemo } from "react";

import { COMMON_ICONS } from "./elements";

const MOST_ICONS = 90;

export function useIcons(query: string): readonly string[] {
  return useMemo(() => {
    const wanted = query.trim();
    return wanted ? findIcons(wanted).slice(0, MOST_ICONS) : COMMON_ICONS;
  }, [query]);
}
