import { ObjectKind } from "../../../objects/shape";
import type { Figure } from "../../../run";
import { changeSetting } from "./settings";

export function imagesIn({ objects }: Pick<Figure, "objects">): string[] {
  return [...new Set(objects.filter(isImage).map(({ look }) => look.text))];
}

// Null when one line makes other things too, and they would change with it.
export function renameImage(figure: Figure, from: string, to: string): Figure | null {
  const images = figure.objects.filter((each) => isImage(each) && each.look.text === from);
  const moment = { step: 0, seconds: Infinity };
  const setup = changeSetting(figure, images, moment, "text", to);
  return setup?.others === 0 ? setup.figure : null;
}

function isImage({ shape }: Figure["objects"][number]): boolean {
  return shape.kind === ObjectKind.Image;
}
