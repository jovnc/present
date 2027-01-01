import { Color, isHex, type Paint } from "@present/figure";
import { useTranslations } from "use-intl";

import { Hint } from "@/components/hint";
import { COLORS } from "@/features/slide/colors";

import { Row } from "./row";
import { WrittenInput } from "./written-input";

const EXAMPLE = "#2f7bf6";

type ColorPickerProps = { value: Paint | undefined; onPick: (color: Paint) => void };

export function ColorPicker({ value, onPick }: ColorPickerProps) {
  const t = useTranslations("Authoring.format");
  const custom = value !== undefined && isHex(value) ? value : "";
  return (
    <fieldset aria-label={t("color")} className="min-w-0 py-1">
      <div className="grid grid-cols-10 gap-1">
        {Object.values(Color).map((color) => (
          <Hint key={color} label={t(`colors.${color}`)}>
            <button
              type="button"
              aria-label={t(`colors.${color}`)}
              aria-pressed={color === value}
              onClick={() => onPick(color)}
              className="aspect-square w-full max-w-7 rounded-full border-2 border-background ring-ring outline-none hover:scale-110 focus-visible:ring-2 aria-pressed:ring-2 aria-pressed:ring-select"
              style={{ background: COLORS[color] }}
            />
          </Hint>
        ))}
      </div>
      <CustomColor key={custom} value={custom} onPick={onPick} />
    </fieldset>
  );
}

function CustomColor({ value, onPick }: { value: string; onPick: (color: Paint) => void }) {
  const t = useTranslations("Authoring.format");
  const pick = (text: string) => {
    const hex = `#${text.trim().replace("#", "")}`;
    if (isHex(hex)) onPick(hex);
  };
  return (
    <Row label={t("otherColor")}>
      <Hint label={t("chooseColor")}>
        <input
          ref={(input) => {
            const onChosen = () => pick(input?.value ?? "");
            input?.addEventListener("change", onChosen);
            return () => input?.removeEventListener("change", onChosen);
          }}
          type="color"
          aria-label={t("chooseColor")}
          defaultValue={/^#.{6}$/.test(value) ? value : EXAMPLE}
          className="size-7 shrink-0 cursor-pointer rounded-md border-none bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </Hint>
      <WrittenInput
        label={t("customColor")}
        written={value}
        placeholder={EXAMPLE}
        onWrite={pick}
        className="w-24"
      />
    </Row>
  );
}
