import type { FigureObject, Play, Track } from "@present/figure";
import { Group } from "lucide-react";
import { memo } from "react";
import { useTranslations } from "use-intl";

import { Hint } from "@/components/hint";
import { cn } from "@/lib/utils";

import { EFFECT_COLORS, EFFECTS, KINDS } from "../model/appearance";
import { useAnimationLabel } from "../model/hooks/use-animation-label";
import { useThingsLabel } from "../model/hooks/use-things-label";
import { inHundredths } from "../model/seconds";
import { Grip } from "./hooks/use-bar-drag";
import { scrollIntoView } from "./hooks/use-scroll";
import { lanesOf } from "./lanes";
import { type Scale, spanOf, TAIL, xOf } from "./scale";

const LANE = 24;
const PADDING = 3;

type TracksProps = {
  tracks: readonly Track[];
  step: number;
  scale: Scale;
  selected: readonly FigureObject[];
  play: Play | null;
};

export const Tracks = memo(function Tracks({ tracks, step, scale, selected, play }: TracksProps) {
  const t = useTranslations("Authoring.timeline");
  const labelOf = useThingsLabel();
  return (
    <ul aria-label={t("things")}>
      {tracks.map((track, index) => {
        const [first, ...others] = track.objects;
        const Icon = first && (others.length > 0 ? Group : KINDS[first.shape.kind].Icon);
        const label = track.isShared
          ? t("sharedRow", { count: track.objects.length })
          : labelOf(track.objects);
        const lanes = lanesOf(track.plays);
        const isChosen = track.objects.some(({ id }) => selected.some((each) => each.id === id));
        return (
          <li
            key={first?.id}
            ref={isChosen ? scrollIntoView : undefined}
            data-chosen={isChosen || undefined}
            className="group/track flex scroll-mt-10.25 border-b border-border/50 data-chosen:bg-select/8"
            style={{ height: (Math.max(...lanes, 0) + 1) * LANE + PADDING * 2 }}
          >
            <div className="sticky left-0 z-20 w-42 shrink-0 border-r bg-sidebar">
              <Hint label={label} side="top">
                <button
                  type="button"
                  data-track={index}
                  className="flex size-full items-center gap-2 px-2.5 text-left text-sm text-muted-foreground outline-none group-data-chosen/track:bg-select/8 group-data-chosen/track:text-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                >
                  {Icon && <Icon className="size-4 shrink-0" />}
                  <span className="truncate">{label}</span>
                </button>
              </Hint>
            </div>
            <div data-time className="relative grow" style={{ minWidth: scale.width + TAIL }}>
              {track.seen.map((stretch) => (
                <Hint
                  key={`${stretch.from.step} ${stretch.from.seconds}`}
                  label={t("onScreen")}
                  side="top"
                  isFollowing
                >
                  <span
                    className="absolute inset-y-1 rounded-md bg-foreground/5"
                    style={spanOf(scale, stretch)}
                  />
                </Hint>
              ))}
              {track.plays.map((each, order) => (
                <Bar
                  key={order}
                  id={`${index} ${order}`}
                  play={each}
                  scale={scale}
                  lane={lanes[order] ?? 0}
                  isInStep={each.step === step}
                  isChosen={each.source === play?.source}
                />
              ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
});

type BarProps = {
  play: Play;
  scale: Scale;
  lane: number;
  id: string;
  isInStep: boolean;
  isChosen: boolean;
};

function Bar({ play, scale, lane, id, isInStep, isChosen }: BarProps) {
  const t = useTranslations("Authoring.timeline");
  const labelOf = useAnimationLabel();
  const thingsOf = useThingsLabel();
  const { name, step, start, end, objects, count } = play;
  const label = labelOf(name, objects);
  const described = t("bar", {
    name: label,
    things: thingsOf(objects),
    step: step + 1,
    start: inHundredths(start),
    end: inHundredths(end),
  });
  return (
    <Hint
      label={label}
      detail={t("span", { start: inHundredths(start), end: inHundredths(end) })}
      side="top"
      isFollowing
    >
      <button
        type="button"
        data-bar={id}
        tabIndex={isInStep ? 0 : -1}
        data-chosen={isChosen || undefined}
        aria-label={described}
        className="group/bar absolute flex cursor-grab items-center overflow-hidden rounded-md border border-current/50 bg-current/20 text-xs outline-none hover:border-current focus-visible:ring-2 focus-visible:ring-ring data-chosen:border-current data-chosen:bg-current"
        style={{
          color: EFFECT_COLORS[EFFECTS[name]],
          left: xOf(scale, { step, seconds: start }),
          width: Math.max(6, (end - start) * scale.perSecond),
          top: PADDING + lane * LANE + 1,
          height: LANE - 2,
        }}
      >
        <Edge grip={Grip.Start} />
        <span className="pointer-events-none truncate px-1.5 text-foreground group-data-chosen/bar:text-background">
          {count > 1 ? t("repeated", { name: label, count }) : label}
        </span>
        <Edge grip={Grip.End} />
      </button>
    </Hint>
  );
}

function Edge({ grip }: { grip: Grip.Start | Grip.End }) {
  return (
    <span
      data-edge={grip}
      className={cn(
        "absolute inset-y-0 w-[min(0.5rem,25%)] cursor-ew-resize",
        grip === Grip.Start ? "left-0" : "right-0",
      )}
    />
  );
}
