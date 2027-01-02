import { ImageIssueCode, MAX_IMAGE_PIXELS } from "@shared/features/authoring/constants";

export type Loaded = HTMLImageElement | ImageIssueCode;

const loads = new Map<string, { version: number; done: Promise<void> }>();
const loaded = new Map<string, Loaded>();
const listeners = new Set<() => void>();

export function imageNamed(name: string): Loaded | undefined {
  return loaded.get(name);
}

export function watchImages(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function loadImages(names: readonly string[]): Promise<void> {
  if (names.length === 0) return;
  const versions = await window.api.imageVersions(names);
  await Promise.all(names.map((name) => load(name, versions[name] ?? 0)));
}

function load(name: string, version: number): Promise<void> {
  const latest = loads.get(name);
  if (latest?.version === version) return latest.done;
  const done = decoded(name, version).then((image) => {
    if (loads.get(name)?.version !== version) return;
    loaded.set(name, image);
    for (const listener of listeners) listener();
  });
  loads.set(name, { version, done });
  return done;
}

async function decoded(name: string, version: number): Promise<Loaded> {
  if (version === 0) return ImageIssueCode.Unreadable;
  const image = new Image();
  const path = name.split("/").map(encodeURIComponent).join("/");
  image.src = `${window.api.imagesAt}${path}?v=${version}`;
  try {
    await new Promise((done, failed) => {
      image.addEventListener("load", done);
      image.addEventListener("error", failed);
    });
    // The size is known before the picture is decoded, which takes 4 bytes of memory a pixel.
    if (image.naturalWidth * image.naturalHeight > MAX_IMAGE_PIXELS) return ImageIssueCode.TooLarge;
    await image.decode();
    return image;
  } catch {
    return ImageIssueCode.Unreadable;
  }
}
