import { FigureObject, ObjectKind } from "@present/figure";
import { useTranslations } from "use-intl";

export function useThingsLabel() {
  const t = useTranslations("Authoring.elements.names");
  const nameOf = ({ shape, initial }: FigureObject): string => {
    const [line = ""] = initial.text.split("\n");
    if (shape.kind === ObjectKind.Icon) return line.replaceAll("-", " ");
    if (shape.kind === ObjectKind.Image) return line.split("/").at(-1) ?? line;
    if (line !== "") return line;
    const ends = "start" in shape ? [shape.start, shape.end] : [];
    const joined = ends.filter((end) => end instanceof FigureObject);
    return joined.length < 2 ? t(shape.kind) : joined.map(nameOf).join(" → ");
  };
  return (objects: readonly FigureObject[]) => [...new Set(objects.map(nameOf))].join(", ");
}
