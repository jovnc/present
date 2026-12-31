import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { EditorView } from "@codemirror/view";
import { tags } from "@lezer/highlight";

import { CODE_FONT } from "../drawing/measure-text";

const colors = HighlightStyle.define([
  { tag: tags.keyword, color: "var(--code-keyword)" },
  { tag: tags.string, color: "var(--code-text)" },
  { tag: [tags.number, tags.bool, tags.null], color: "var(--code-value)" },
  { tag: tags.function(tags.variableName), color: "var(--code-call)" },
  { tag: tags.function(tags.propertyName), color: "var(--code-call)" },
  { tag: tags.comment, color: "var(--code-comment)" },
]);

const theme = EditorView.theme({
  "&": { height: "100%", fontSize: "12.5px" },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": { fontFamily: CODE_FONT, lineHeight: "1.65" },
  ".cm-content": { padding: "12px 0" },
  ".cm-gutters": {
    backgroundColor: "transparent",
    border: "none",
    color: "var(--muted-foreground)",
  },
  ".cm-cursor": { borderLeftColor: "var(--foreground)" },
  ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "transparent" },
  "&.cm-focused .cm-activeLine": {
    backgroundColor: "color-mix(in srgb, var(--foreground) 6%, transparent)",
  },
  ".cm-selectionBackground, &.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground":
    {
      backgroundColor: "var(--code-lit)",
    },
  ".cm-chosen": { backgroundColor: "var(--code-chosen)", borderRadius: "3px" },
  ".cm-lit": {
    backgroundColor: "var(--code-lit)",
    borderRadius: "3px",
    whiteSpace: "break-spaces",
  },
  ".cm-lintRange-error": { animation: "appear 0s 0.5s both" },
  "@keyframes appear": { from: { backgroundImage: "none" } },
  ".cm-tooltip": {
    border: "1px solid var(--border)",
    borderRadius: "8px",
    backgroundColor: "var(--popover)",
    boxShadow: "0 4px 16px rgb(0 0 0 / 10%)",
  },
  ".cm-tooltip.cm-tooltip-autocomplete": {
    "& > ul": { fontFamily: CODE_FONT, maxHeight: "18em", padding: "4px" },
    "& > ul > li": { padding: "2px 8px", borderRadius: "5px" },
    "& > ul > li[aria-selected]": {
      backgroundColor: "var(--primary)",
      color: "var(--primary-foreground)",
    },
    "& > ul > completion-section": {
      border: "none",
      padding: "6px 8px 2px",
      color: "var(--muted-foreground)",
      fontFamily: "var(--font-sans)",
      fontSize: "11px",
    },
  },
  ".cm-completionDetail": { fontStyle: "normal", opacity: "0.6" },
  ".cm-tooltip.cm-completionInfo": {
    padding: "6px 10px",
    margin: "0 4px",
    fontFamily: "var(--font-sans)",
  },
});

export const codeTheme = [syntaxHighlighting(colors), theme];
