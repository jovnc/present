import { useEffect, useState } from "react";

import { useDark } from "@/features/settings/use-dark";

import { FigureEditor } from "./figure-editor";

export function AuthoringScreen() {
  const [text, setText] = useState<string>();
  useDark();

  useEffect(() => {
    void window.api.getFigure().then(setText);
  }, []);

  return text === undefined ? null : <FigureEditor initialText={text} />;
}
