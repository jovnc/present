import { ANIMATION_LENGTHS, CODE_SIZES, Theme } from "@shared/features/settings/constants";
import type { Settings } from "@shared/features/settings/settings";
import { Monitor, Moon, Sun } from "lucide-react";
import { type ReactNode, useId } from "react";
import { useTranslations } from "use-intl";

import { NumberField } from "@/components/ui/number-field";
import { Segment, SegmentedControl } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";

import { useSettings } from "./use-settings";

const THEMES = [
  { theme: Theme.System, Icon: Monitor },
  { theme: Theme.Light, Icon: Sun },
  { theme: Theme.Dark, Icon: Moon },
];

export function GeneralPage() {
  const t = useTranslations("Settings");
  const { theme, snapping, animationLength, codeSize } = useSettings();
  const stepLabels = (name: string) => ({
    label: name,
    lessLabel: t("less", { name }),
    moreLabel: t("more", { name }),
  });
  return (
    <div className="min-h-0 flex-1 [scrollbar-width:thin] overflow-y-auto px-5 pb-5">
      <Row label={t("theme")}>
        {(id) => (
          <SegmentedControl
            aria-labelledby={id}
            value={theme}
            onValueChange={(next) => change({ theme: next })}
          >
            {THEMES.map(({ theme: value, Icon }) => (
              <Segment key={value} value={value}>
                <Icon />
                {t(value)}
              </Segment>
            ))}
          </SegmentedControl>
        )}
      </Row>
      <Row label={t("snapping")} detail={t("snappingDetail")}>
        {(id) => (
          <Switch
            aria-labelledby={id}
            checked={snapping}
            onCheckedChange={(isOn) => change({ snapping: isOn })}
          />
        )}
      </Row>
      <Row label={t("animationLength")} detail={t("animationLengthDetail")}>
        {() => (
          <NumberField
            {...ANIMATION_LENGTHS}
            step={0.1}
            {...stepLabels(t("animationLength"))}
            value={animationLength}
            onChange={(seconds) => change({ animationLength: seconds })}
          />
        )}
      </Row>
      <Row label={t("codeSize")}>
        {() => (
          <NumberField
            {...CODE_SIZES}
            step={0.5}
            {...stepLabels(t("codeSize"))}
            value={codeSize}
            onChange={(size) => change({ codeSize: size })}
          />
        )}
      </Row>
    </div>
  );
}

type RowProps = { label: string; detail?: string; children: (labelId: string) => ReactNode };

function Row({ label, detail, children }: RowProps) {
  const id = useId();
  return (
    <div className="flex min-h-15 items-center justify-between gap-6 border-t py-3">
      <div className="text-sm">
        <span id={id}>{label}</span>
        {detail && <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p>}
      </div>
      {children(id)}
    </div>
  );
}

function change(settings: Partial<Settings>) {
  void window.api.changeSettings(settings);
}
