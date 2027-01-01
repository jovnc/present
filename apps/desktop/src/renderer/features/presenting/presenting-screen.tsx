import { type Presented, PresentedKind } from "@shared/features/presenting/ipc";
import { useEffect, useLayoutEffect, useState } from "react";

import { FigureView } from "./figure-view";
import { PagesView } from "./pages/pages-view";

export function PresentingScreen() {
  const [presented, setPresented] = useState<Presented>();

  useLayoutEffect(() => {
    document.body.classList.add("bg-transparent");
    return () => document.body.classList.remove("bg-transparent");
  }, []);
  useEffect(() => {
    void window.api.getPresented().then(setPresented);
  }, []);

  switch (presented?.kind) {
    case PresentedKind.Pages:
      return <PagesView presentation={presented.presentation} />;
    case PresentedKind.Figure:
      return <FigureView text={presented.text} />;
    case undefined:
      return null;
  }
}
