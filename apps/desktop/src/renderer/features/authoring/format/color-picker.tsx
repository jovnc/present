import { Color, isHex, type Paint } from "@present/figure";
import { useTranslations } from "use-intl";

import { Hint } from "@/components/hint";
import { COLORS, paint } from "@/features/slide/colors";

import { Row } from "./row";
import { WrittenInput } from "./written-input";

const EXAMPLE = "#rrggbb";

type ColorPickerProps = { value: Paint | undefined; onPick: (color: Paint) => void };

export function ColorPicker({ value, onPick }: ColorPickerProps) {
  const t = useTranslations("Authoring.format");
  return (
    <fieldset aria-label={t("color")} className="min-w-0 py-1">
      <div className="mb-1 grid grid-cols-10 gap-1">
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
      <CustomColor value={value} onPick={onPick} />
    </fieldset>
  );
}

function CustomColor({ value, onPick }: ColorPickerProps) {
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
          onClick={({ currentTarget }) => {
            currentTarget.value = shownOn(currentTarget);
          }}
          style={{ background: value && paint(value) }}
          className="size-7 shrink-0 cursor-pointer appearance-none rounded-md border border-input p-0 outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-color-swatch-wrapper]:hidden"
        />
      </Hint>
      <WrittenInput
        label={t("customColor")}
        written={value !== undefined && isHex(value) ? value : ""}
        placeholder={EXAMPLE}
        onWrite={pick}
        className="ml-1 w-24"
      />
    </Row>
  );
}

function shownOn(swatch: Element): string {
  const channels = getComputedStyle(swatch).backgroundColor.match(/\d+/g) ?? [];
  const hex = channels.slice(0, 3).map((channel) => Number(channel).toString(16).padStart(2, "0"));
  return `#${hex.join("")}`;
}
