import { type NewObject, ObjectKind, WEB_PAGE } from "@present/figure";
import { type ComponentProps, type MouseEvent, type Ref, useState } from "react";
import { useTranslations } from "use-intl";

import { SearchField } from "@/components/search-field";

import { Section, type TileName, tilesIn } from "../model/appearance";
import { useElements } from "../model/hooks/use-elements";
import { useIcons } from "../model/hooks/use-icons";
import type { PageActions } from "../model/hooks/use-page-actions";
import { IconGrid } from "../model/icon-grid";
import { PreviewTile } from "../model/preview-tile";
import { WebPageTile } from "./web-page-tile";

type ElementsPanelProps = {
  searchRef: Ref<HTMLInputElement>;
  isEnabled: boolean;
  armed: NewObject | null;
  onPick: (picked: NewObject) => void;
  onAdd: (picked: NewObject) => void;
  onCarry: (picked: NewObject | null) => void;
  pageActions: PageActions;
};

export function ElementsPanel({ searchRef, isEnabled, armed, ...props }: ElementsPanelProps) {
  const { onPick, onAdd, onCarry, pageActions } = props;
  const t = useTranslations();
  const elementNamed = useElements();
  const [query, setQuery] = useState("");
  const [isAddingPage, setIsAddingPage] = useState(false);
  const wanted = query.trim().toLowerCase();
  const icons = useIcons(query);
  const isWanted = (name: TileName) =>
    `${t(`Authoring.elements.names.${name}`)} ${t(`Authoring.elements.searchWords.${name}`)}`
      .toLowerCase()
      .includes(wanted);
  const rankOf = (names: readonly TileName[]) =>
    names.some((name) => t(`Authoring.elements.names.${name}`).toLowerCase().startsWith(wanted))
      ? 0
      : 1;
  const sections = Object.values(Section)
    .map((section) => ({
      section,
      names: tilesIn(section)
        .filter(isWanted)
        .toSorted((one, other) => rankOf([one]) - rankOf([other])),
    }))
    .filter(({ names }) => names.length > 0)
    .toSorted((one, other) => rankOf(one.names) - rankOf(other.names));
  const addFirst = (field: HTMLInputElement) => {
    const [name] = sections.flatMap(({ names }) => names);
    const [contents] = icons;
    if ((!name && !contents) || !isEnabled || wanted === "") return;
    field.blur();
    if (name === WEB_PAGE) setIsAddingPage(true);
    else onAdd(name ? elementNamed(name) : { kind: ObjectKind.Icon, contents });
  };
  const tile = (picked: NewObject): ComponentProps<"button"> => ({
    disabled: !isEnabled,
    draggable: isEnabled,
    "aria-pressed": armed?.kind === picked.kind,
    onClick: (event) => (isFromKeyboard(event) ? onAdd : onPick)(picked),
    onDragStart: ({ dataTransfer }) => {
      dataTransfer.effectAllowed = "copy";
      dataTransfer.setData("text/plain", picked.kind);
      onCarry(picked);
    },
    onDragEnd: () => onCarry(null),
  });

  return (
    <aside
      className="row-span-2 flex min-h-0 flex-col border-r bg-sidebar"
      aria-label={t("Authoring.elements.title")}
    >
      <div className="p-3 pb-2">
        <SearchField
          ref={searchRef}
          label={t("Settings.commands.searchElements")}
          value={query}
          onChange={setQuery}
          onEnter={addFirst}
        />
      </div>
      <div className="min-h-0 flex-1 [scrollbar-width:thin] overflow-y-auto px-2 pb-4">
        {sections.map(({ section, names }) => (
          <TileSection key={section} title={t(`Authoring.elements.sections.${section}`)}>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(3rem,1fr))] gap-0.5">
              {names.map((name) =>
                name === WEB_PAGE ? (
                  <WebPageTile
                    key={name}
                    isOpen={isAddingPage}
                    isEnabled={isEnabled}
                    onOpenChange={setIsAddingPage}
                    onAdd={pageActions.add}
                    onChoose={pageActions.addChosen}
                  />
                ) : (
                  <PreviewTile
                    key={name}
                    sample={name}
                    label={t(`Authoring.elements.names.${name}`)}
                    {...tile(elementNamed(name))}
                  />
                ),
              )}
            </div>
          </TileSection>
        ))}
        {icons.length > 0 && (
          <TileSection title={t("Authoring.elements.sections.icons")}>
            <IconGrid
              names={icons}
              tile={(contents) => tile({ kind: ObjectKind.Icon, contents })}
            />
          </TileSection>
        )}
        {sections.length + icons.length === 0 && (
          <p className="px-1 py-6 text-center text-sm text-muted-foreground">
            {t("Authoring.elements.noMatches", { query: query.trim() })}
          </p>
        )}
      </div>
    </aside>
  );
}

function isFromKeyboard({ detail }: MouseEvent): boolean {
  return detail === 0;
}

function TileSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-3 first:mt-0">
      <h2 className="px-1 pb-1 text-xs font-medium text-muted-foreground">{title}</h2>
      {children}
    </section>
  );
}
