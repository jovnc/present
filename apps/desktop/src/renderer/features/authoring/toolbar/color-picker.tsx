import { Color, isHex, type Paint, type SettingValue } from "@present/figure";
import { useState } from "react";
import { useTranslations } from "use-intl";

import { Button } from "@/components/ui/button";

import { COLORS, paint } from "../drawing/colors";
import { Picker } from "./picker";

const MIXED = `conic-gradient(${[Color.Red, Color.Yellow, Color.Green, Color.Blue, Color.Red].map((color) => COLORS[color]).join(", ")})`;
const EXAMPLE = "#2f7bf6";

type ColorPickerProps = { value: SettingValue | undefined; onPick: (color: Paint) => void };

export function ColorPicker({ value, onPick }: ColorPickerProps) {
  const t = useTranslations("Authoring.toolbar");
  const named = Object.values(Color).find((color) => color === value);
  const custom = typeof value === "string" && isHex(value) ? value : null;
  const current = custom ?? named;
  return (
    <Picker
      className="grid grid-cols-5 gap-1"
      trigger={
        <Button variant="ghost" size="icon-sm" aria-label={t("color")}>
          <span
            className="size-4 rounded-full ring-1 ring-foreground/15"
            style={{ background: current ? paint(current) : MIXED }}
          />
        </Button>
      }
    >
      {(close) => {
        const pick = (color: Paint) => {
          onPick(color);
          close();
        };
        return (
          <>
            {Object.values(Color).map((color) => (
              <button
                key={color}
                type="button"
                title={t(`colors.${color}`)}
                aria-label={t(`colors.${color}`)}
                aria-pressed={color === current}
                onClick={() => pick(color)}
                className="size-7 rounded-full border-2 border-popover ring-ring outline-none hover:scale-110 focus-visible:ring-2 aria-pressed:ring-2"
                style={{ background: COLORS[color] }}
              />
            ))}
            <CustomColor value={custom ?? ""} onPick={pick} />
          </>
        );
      }}
    </Picker>
  );
}

function CustomColor({ value, onPick }: { value: string; onPick: (color: Paint) => void }) {
  const t = useTranslations("Authoring.toolbar");
  const [typed, setTyped] = useState(value);
  const pick = (text: string) => {
    const hex = `#${text.trim().replace("#", "")}`;
    if (isHex(hex)) onPick(hex);
  };
  return (
    <div className="col-span-full mt-1 flex items-center gap-1.5 border-t pt-2">
      <input
        ref={(input) => {
          const onChosen = () => pick(input?.value ?? "");
          input?.addEventListener("change", onChosen);
          return () => input?.removeEventListener("change", onChosen);
        }}
        type="color"
        aria-label={t("chooseColor")}
        title={t("chooseColor")}
        value={/^#.{6}$/.test(typed) ? typed : EXAMPLE}
        onChange={({ target }) => setTyped(target.value)}
        className="size-7 shrink-0 cursor-pointer rounded-md border-none bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <input
        value={typed}
        placeholder={EXAMPLE}
        aria-label={t("customColor")}
        title={t("customColor")}
        spellCheck={false}
        onChange={({ target }) => setTyped(target.value)}
        onKeyDown={({ key, currentTarget }) => key === "Enter" && pick(currentTarget.value)}
        className="h-7 w-0 grow rounded-md border border-input bg-background px-2 text-sm outline-none focus:border-ring"
      />
    </div>
  );
}
