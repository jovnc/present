import { useEffect, useState } from "react";

import { FigureEditor } from "./figure-editor";

export function AuthoringScreen() {
  const [text, setText] = useState<string>();

  useEffect(() => {
    void window.api.getFigure().then(setText);
  }, []);

  return text === undefined ? null : <FigureEditor initialText={text} />;
}
