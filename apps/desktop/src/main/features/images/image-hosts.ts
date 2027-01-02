import { randomUUID } from "node:crypto";

import { type FigureImages, imageResponse, imageVersions } from "./figure-images";

export const IMAGE_SCHEME = "figure-image";

type Closing = { on: (event: "closed", act: () => void) => unknown };

const figuresByHost = new Map<string, () => FigureImages>();

export function hostImages(window: Closing, figure: () => FigureImages): string {
  const host = randomUUID();
  figuresByHost.set(host, figure);
  window.on("closed", () => figuresByHost.delete(host));
  return `${IMAGE_SCHEME}://${host}/`;
}

export async function versionsAt(address: string, names: readonly string[]) {
  const figure = figureAt(address);
  return figure ? imageVersions(figure, names) : {};
}

export async function imageAt(url: string): Promise<Response> {
  const figure = figureAt(url);
  const [, path = ""] = /^[^:]+:\/\/[^/]+\/([^?#]*)/.exec(url) ?? [];
  const name = decoded(path);
  return figure && name ? imageResponse(figure, name) : new Response(null, { status: 404 });
}

function figureAt(url: string): FigureImages | undefined {
  return figuresByHost.get(URL.parse(url)?.host ?? "")?.();
}

function decoded(path: string): string | null {
  try {
    return decodeURIComponent(path);
  } catch {
    return null;
  }
}
