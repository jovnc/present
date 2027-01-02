import { type NewObject, ObjectKind, WEB_PAGE } from "@present/figure";
import { type ComponentProps, type MouseEvent, type Ref, useState } from "react";
import { useTranslations } from "use-intl";

import { Section, SECTION_ICONS, sectionOf, type TileName, tilesIn } from "../model/appearance";
import type { Arming } from "../model/hooks/use-arming";
import { useElements } from "../model/hooks/use-elements";
import type { PageActions } from "../model/hooks/use-page-actions";
import { IconSearch } from "../model/icon-search";
import { ElementSearch } from "./element-search";
import { InsertButton } from "./insert-button";
import { TileGrid } from "./tile-grid";
import { WebPageForm } from "./web-page-form";

const MOST_COLUMNS = 5;

type InsertBarProps = {
  searchRef: Ref<HTMLInputElement>;
  isEnabled: boolean;
  arming: Arming;
  isCarrying: boolean;
  onCarry: (picked: NewObject | null) => void;
  pageActions: PageActions;
};

export function InsertBar({ searchRef, isEnabled, arming, isCarrying, ...props }: InsertBarProps) {
  const { armed, pick, add } = arming;
  const { onCarry, pageActions } = props;
  const t = useTranslations("Authoring.elements");
  const elementNamed = useElements();
  const [open, setOpen] = useState<Section | null>(null);
  const [query, setQuery] = useState("");
  const show = (section: Section | null) => {
    setOpen(section);
    setQuery("");
  };
  const search = (words: string) => {
    setOpen(null);
    setQuery(words);
  };

  const tileFor = (picked: NewObject): ComponentProps<"button"> => ({
    disabled: !isEnabled,
    draggable: isEnabled,
    "aria-pressed": armed?.kind === picked.kind,
    onClick: (event) => {
      show(null);
      (isFromKeyboard(event) ? add : pick)(picked);
    },
    onDragStart: ({ dataTransfer }) => {
      dataTransfer.effectAllowed = "copy";
      dataTransfer.setData("text/plain", picked.kind);
      onCarry(picked);
    },
    onDragEnd: () => {
      onCarry(null);
      show(null);
    },
  });
  const tile = (name: TileName): ComponentProps<"button"> =>
    name === WEB_PAGE
      ? { disabled: !isEnabled, onClick: () => show(Section.WebPage) }
      : tileFor(elementNamed(name));
  const iconTile = (contents: string) => tileFor({ kind: ObjectKind.Icon, contents });

  const contentsOf = (section: Section) => {
    if (section === Section.Icons) {
      return (
        <IconSearch
          tile={iconTile}
          onEnter={(contents) => {
            show(null);
            add({ kind: ObjectKind.Icon, contents });
          }}
        />
      );
    }
    if (section === Section.WebPage) {
      return (
        <WebPageForm
          onAdd={(typed) => {
            show(null);
            pageActions.add(typed);
          }}
          onChoose={() => {
            show(null);
            pageActions.addChosen();
          }}
        />
      );
    }
    const names = tilesIn(section);
    return <TileGrid names={names} columns={Math.min(names.length, MOST_COLUMNS)} tile={tile} />;
  };

  return (
    <fieldset aria-label={t("title")} className="flex min-w-0 items-center gap-0.5">
      {Object.values(Section).map((section) => (
        <InsertButton
          key={section}
          label={t(`sections.${section}`)}
          Icon={SECTION_ICONS[section]}
          isEnabled={isEnabled}
          isArmed={armed !== null && sectionOf(armed.kind) === section}
          isOpen={open === section}
          isCarrying={isCarrying}
          isForm={section === Section.WebPage}
          onOpenChange={(isOpen) => {
            if (isOpen) show(section);
            else if (!isCarrying) setOpen((now) => (now === section ? null : now));
          }}
        >
          {contentsOf(section)}
        </InsertButton>
      ))}
      <ElementSearch
        ref={searchRef}
        query={query}
        isCarrying={isCarrying}
        onSearch={search}
        tile={tile}
        iconTile={iconTile}
      />
    </fieldset>
  );
}

function isFromKeyboard({ detail }: MouseEvent): boolean {
  return detail === 0;
}
