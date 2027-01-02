import { type Figure, imagesIn } from "@present/figure";

import { loadImages } from "@/features/slide/images";
import { PAGE_WAIT_MS } from "@/features/slide/pages/step-motion";

export async function imagesReady(figure: Figure): Promise<void> {
  const late = new Promise<void>((done) => setTimeout(done, PAGE_WAIT_MS));
  await Promise.race([loadImages(imagesIn(figure)), late]);
}
