import { useTranslations } from "use-intl";

import { type TileName, TILES } from "../../model/appearance";
import { useIcons } from "../../model/hooks/use-icons";

export function useMatches(query: string) {
  const t = useTranslations("Authoring.elements");
  const icons = useIcons(query);
  const wanted = query.trim().toLowerCase();
  const isWanted = (name: TileName) =>
    `${t(`names.${name}`)} ${t(`searchWords.${name}`)}`.toLowerCase().includes(wanted);
  const rankOf = (name: TileName) => (t(`names.${name}`).toLowerCase().startsWith(wanted) ? 0 : 1);
  const names = TILES.filter(isWanted).toSorted((one, other) => rankOf(one) - rankOf(other));
  return { names, icons };
}
