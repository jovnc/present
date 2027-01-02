import type { Settings } from "@shared/features/settings/settings";
import { useState } from "react";
import { useMessages, useTranslations } from "use-intl";

import { SearchField } from "@/components/search-field";
import { Button } from "@/components/ui/button";
import {
  COMMAND_NAMES,
  CommandGroup,
  type CommandName,
  COMMANDS,
  commandWith,
  FIXED_SHORTCUTS,
  isReserved,
  keysFor,
  withKeys,
} from "@/features/commands/commands";
import { isMac, partsOf, showKeys } from "@/features/commands/keys";

import { type Asking, AskingKind } from "./asking";
import { useSettings } from "./hooks/use-settings";
import { KeyCaps } from "./key-caps";
import { ShortcutRow } from "./shortcut-row";

export function ShortcutsPage() {
  const t = useTranslations();
  const keyWords: Record<string, string> = useMessages().Settings.keyWords[isMac ? "mac" : "other"];
  const { shortcuts } = useSettings();
  const [query, setQuery] = useState("");
  const [asked, setAsked] = useState<{ name: CommandName; asking: Asking } | null>(null);

  const isWanted = (label: string, keys: readonly string[]) => {
    const spelled = keys.flatMap(partsOf).map((part) => keyWords[part] ?? part);
    const words = [label, ...keys.map(showKeys), ...spelled].join(" ").toLowerCase();
    return query
      .toLowerCase()
      .split(/\s+/)
      .every((word) => words.includes(word));
  };

  const use = (name: CommandName, keys: string | null) => {
    setAsked(null);
    if (keysFor(name, shortcuts) !== keys) save(withKeys(shortcuts, name, keys));
  };
  const askFor = (name: CommandName, keys: string | null) => {
    const owner = keys === null ? undefined : commandWith(keys, shortcuts);
    if (keys !== null && isReserved(keys)) {
      setAsked({ name, asking: { kind: AskingKind.Listening, refused: keys } });
    } else if (keys !== null && owner && owner !== name) {
      setAsked({ name, asking: { kind: AskingKind.Taken, keys, owner } });
    } else use(name, keys);
  };

  const groups = Object.values(CommandGroup)
    .map((group) => ({
      group,
      names: COMMAND_NAMES.filter((name) => {
        const keys = keysFor(name, shortcuts);
        return (
          COMMANDS[name].group === group &&
          isWanted(t(`Settings.commands.${name}`), keys ? [keys] : [])
        );
      }),
    }))
    .filter(({ names }) => names.length > 0);
  const fixed = FIXED_SHORTCUTS.filter(({ label, keys }) => isWanted(t(label), keys));

  return (
    <>
      <div className="flex gap-2 px-5 pb-3">
        <div className="flex-1">
          <SearchField label={t("Settings.searchShortcuts")} value={query} onChange={setQuery} />
        </div>
        {COMMAND_NAMES.some((name) => shortcuts[name] !== undefined) && (
          <Button
            variant="outline"
            onClick={() => {
              setAsked(null);
              save({});
            }}
          >
            {t("Settings.resetAll")}
          </Button>
        )}
      </div>
      <div className="min-h-0 flex-1 [scrollbar-width:thin] overflow-y-auto border-t px-5 pb-5">
        {groups.map(({ group, names }) => (
          <Group key={group} title={t(`Settings.commandGroups.${group}`)}>
            {names.map((name) => (
              <ShortcutRow
                key={name}
                name={name}
                keys={keysFor(name, shortcuts)}
                isChanged={shortcuts[name] !== undefined}
                asking={asked?.name === name ? asked.asking : null}
                onListen={() =>
                  setAsked({ name, asking: { kind: AskingKind.Listening, refused: null } })
                }
                onStop={() => setAsked(null)}
                onPress={(keys) => askFor(name, keys)}
                onTake={(keys) => use(name, keys)}
                onRemove={() => use(name, null)}
                onReset={() => askFor(name, COMMANDS[name].keys)}
              />
            ))}
          </Group>
        ))}
        {fixed.length > 0 && (
          <Group title={t("Settings.fixed")}>
            {fixed.map(({ label, keys }) => (
              <li key={label} className="flex h-9 items-center justify-between gap-3 px-1.5">
                {t(label)}
                <span className="flex gap-1.5">
                  {keys.map((each) => (
                    <KeyCaps key={each} keys={each} />
                  ))}
                </span>
              </li>
            ))}
          </Group>
        )}
        {groups.length + fixed.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">
            {t("Authoring.elements.noMatches", { query: query.trim() })}
          </p>
        )}
      </div>
    </>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="pt-4">
      <h3 className="px-1.5 pb-1 text-xs font-medium text-muted-foreground">{title}</h3>
      <ul className="divide-y divide-border/60 text-sm">{children}</ul>
    </section>
  );
}

function save(shortcuts: Settings["shortcuts"]) {
  void window.api.changeSettings({ shortcuts });
}
