import type { Presented } from "@shared/features/presenting/ipc";
import { useEffect, useLayoutEffect, useState } from "react";

import { FigureView } from "./figure-view";

export function PresentingScreen() {
  const [presented, setPresented] = useState<Presented>();

  useLayoutEffect(() => {
    document.body.classList.add("bg-transparent");
    return () => document.body.classList.remove("bg-transparent");
  }, []);
  useEffect(() => {
    void window.api.getPresented().then(setPresented);
  }, []);

  return presented && <FigureView {...presented} />;
}
