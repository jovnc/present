import { type RefObject, useLayoutEffect } from "react";

export function usePagePlace(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    let sent = "";
    const send = () => {
      if (!ref.current) return;
      const { x, y, width, height } = ref.current.getBoundingClientRect();
      const place = { x, y, width, height };
      const written = JSON.stringify(place);
      if (written === sent || width === 0 || height === 0) return;
      sent = written;
      void window.api.placePage(place);
    };
    send();
    const observer = new ResizeObserver(send);
    for (let each: Element | null = ref.current; each; each = each.parentElement) {
      observer.observe(each);
    }
    return () => observer.disconnect();
  }, [ref]);
}
