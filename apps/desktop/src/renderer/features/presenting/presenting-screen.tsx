import { useEffect, useLayoutEffect, useState } from "react";

import { FigureView } from "./figure-view";

export function PresentingScreen() {
  const [text, setText] = useState<string>();

  useLayoutEffect(() => {
    document.body.classList.add("bg-transparent");
    return () => document.body.classList.remove("bg-transparent");
  }, []);
  useEffect(() => {
    void window.api.getPresented().then(setText);
  }, []);

  return text === undefined ? null : <FigureView text={text} />;
}
