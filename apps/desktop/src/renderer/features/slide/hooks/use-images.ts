import { type Figure, imagesIn } from "@present/figure";
import { useEffect, useSyncExternalStore } from "react";

import { imageNamed, loadImages, watchImages } from "../images";

export function useImage(name: string) {
  return useSyncExternalStore(watchImages, () => imageNamed(name));
}

export function useImagesOf(figure: Figure) {
  useEffect(() => {
    const load = () => void loadImages(imagesIn(figure));
    load();
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [figure]);
}
