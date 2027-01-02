import {
  type Figure,
  type FigureObject,
  type NewObject,
  objectsMadeOn,
  type Point,
  stepForLine,
} from "@present/figure";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "use-intl";

import { TooltipProvider } from "@/components/ui/tooltip";
import { useDark } from "@/features/settings/hooks/use-dark";
import { useSettings } from "@/features/settings/hooks/use-settings";
import { SettingsDialog } from "@/features/settings/settings-dialog";
import { SettingsPage, type SettingsView } from "@/features/settings/settings-view";
import { useFigure } from "@/features/slide/hooks/use-figure";
import { useImagesOf } from "@/features/slide/hooks/use-images";

import { Canvas } from "./canvas/canvas";
import { SelectionMenu } from "./canvas/selection-menu";
import type { CodeEditor, CodeUpdate, History } from "./code/code-editor";
import { CodePane } from "./code/code-pane";
import { useChosenCode } from "./code/hooks/use-chosen-code";
import { describeError, lineAt } from "./describe-error";
import { InsertBar } from "./elements/insert-bar";
import { AnimatePanel } from "./format/animate-panel";
import { FormatPanel } from "./format/format-panel";
import { useHandlers } from "./hooks/use-handlers";
import { useShortcuts } from "./hooks/use-shortcuts";
import { useSidePanel } from "./hooks/use-side-panel";
import { useActions } from "./model/hooks/use-actions";
import { useArming } from "./model/hooks/use-arming";
import { CommandHandlers, type Handlers } from "./model/hooks/use-commands";
import type { NoticeAction, Writing } from "./model/hooks/use-outcomes";
import { usePlayActions } from "./model/hooks/use-play-actions";
import { usePlayer } from "./model/hooks/use-player";
import { useSelection } from "./model/hooks/use-selection";
import { useStepActions } from "./model/hooks/use-step-actions";
import { Notice, type NoticeContent } from "./notice";
import { SidePanel } from "./side-panel";
import { StepList } from "./steps/step-list";
import { AnimationMenu } from "./timeline/animation-menu";
import type { Hold, Zoom } from "./timeline/hooks/use-scroll";
import { USUAL_ZOOM, zoomed } from "./timeline/scale";
import { Timeline } from "./timeline/timeline";
import { TopBar } from "./top-bar";

const ZOOM_STEP = 1.4;

export function FigureEditor({ initialText }: { initialText: string }) {
  const t = useTranslations();
  const editor = useRef<CodeEditor>(null);
  const { text, figure, error, run } = useFigure(initialText);
  const { transport, page } = usePlayer(figure);
  useImagesOf(figure);
  const { moment, isAtRest, rest } = transport;
  const { step } = moment;
  const selection = useSelection(figure, step);
  const [preview, setPreview] = useState<Figure | null>(null);
  const [notice, setNotice] = useState<NoticeContent | null>(null);
  const [typing, setTyping] = useState<{ id: number; isNew: boolean } | null>(null);
  const [dataRow, setDataRow] = useState<number | null>(null);
  const [carried, setCarried] = useState<NewObject | null>(null);
  const { showTimeline } = useSettings();
  const panel = useSidePanel(editor, selection);
  useDark();
  const search = useRef<HTMLInputElement>(null);
  const [settings, setSettings] = useState<SettingsView>({
    isOpen: false,
    page: SettingsPage.General,
  });
  const [history, setHistory] = useState<History>({ canUndo: false, canRedo: false });
  const [zoom, setZoom] = useState<Zoom>({ perSecond: USUAL_ZOOM, hold: null });

  const { selected, play } = selection;
  const isGood = error === null;
  const shared = { figure, selection, isEnabled: isGood };
  const editing = typing ? figure.objects[typing.id] : undefined;
  const mistake = error && describeError(t, error);

  const write = (next: Figure, { from = figure, isRepeat }: Writing = {}) =>
    editor.current?.write(from.program.source, next.program.source, isRepeat);
  const settle = () => {
    if (!isAtRest) rest();
  };
  const onNotice = (words: string, action?: NoticeAction) => setNotice({ text: words, action });
  const onEdit = ({ id }: FigureObject) => setTyping({ id, isNew: false });
  const actions = useActions({
    figure,
    step,
    selection,
    write: (next, how) => {
      settle();
      write(next, how);
    },
    onEdit: ({ id }) => setTyping({ id, isNew: true }),
    onNotice,
    onMade: panel.openFormatOnSelect,
    onShowCode: panel.showCode,
    onShow: rest,
    onPlay: (from, { stepLengths: lengths }) => transport.playStep(from, { lengths }),
  });
  const arming = useArming({ selection, onAdd: actions.add, onNotice });
  const playActions = usePlayActions({
    figure,
    step,
    selection,
    write,
    onNotice,
    onRefuse: (reason) => actions.refuse(reason, play?.source),
    onShow: rest,
  });
  const stepActions = useStepActions(transport, actions);
  const panelProps = { ...shared, step, actions };
  const canPlay = transport.isPlaying || (isGood && transport.canPlay);
  const zoomBy = (by: number, hold: Hold = { moment }) =>
    setZoom(({ perSecond }) => ({ perSecond: zoomed(perSecond, by), hold }));
  const slideHandlers = useHandlers({
    figure,
    step,
    selection,
    isPlaying: transport.isPlaying,
    actions,
    playActions,
    onPick: arming.pick,
  });
  const handlers: Handlers = {
    ...(isGood && slideHandlers),
    ...(canPlay && { playOrPause: transport.playOrPause }),
    goBack: () => transport.nudge(-1),
    goForward: () => transport.nudge(1),
    goToStart: transport.goToStart,
    goToEnd: transport.goToEnd,
    searchElements: () => search.current?.focus(),
    togglePanel: panel.toggle,
    toggleTimeline: () => void window.api.changeSettings({ showTimeline: !showTimeline }),
    zoomIn: () => zoomBy(ZOOM_STEP),
    zoomOut: () => zoomBy(1 / ZOOM_STEP),
    openShortcuts: () => setSettings({ isOpen: true, page: SettingsPage.Shortcuts }),
  };
  useShortcuts({
    isEnabled: isGood && !editing,
    transport,
    handlers,
    selection,
    arming,
    actions,
    playActions,
    onEdit,
  });

  const onUpdate = ({ text: changed, visited, history: past }: CodeUpdate) => {
    let latest = { figure, error };
    if (changed !== null) {
      void window.api.changeFigure(changed);
      setNotice(null);
      setHistory(past);
      latest = run(changed);
      if (editing && !latest.figure.objects[editing.id]) setTyping(null);
      const restored = actions.stepRestored(text, changed);
      if (restored !== undefined) rest(restored);
    }
    if (!visited || latest.error) return;
    const next = stepForLine(latest.figure, visited, step);
    if (next !== step) rest(next);
    const made = objectsMadeOn(latest.figure, visited);
    if (made.length > 0) selection.selectFromCode(made, latest.figure);
  };

  useEffect(() => {
    const mistaken = error && mistake !== null ? { ...error, message: mistake } : null;
    editor.current?.underline(text, mistaken);
  }, [text, error, mistake]);

  useChosenCode(editor, { figure, preview, selection });

  const menu = (at?: Point) => (
    <SelectionMenu
      at={at}
      figure={figure}
      step={step}
      selected={selected}
      hasPage={selection.page !== null}
      actions={actions}
      onEdit={onEdit}
    />
  );

  return (
    <CommandHandlers value={handlers}>
      <TooltipProvider>
        <div className="group/editor grid h-screen grid-cols-[auto_minmax(0,1fr)_auto] grid-rows-[auto_minmax(0,1fr)_auto] select-none [&_:disabled]:delay-500">
          <div className="col-span-full">
            <TopBar
              history={history}
              onCommand={(command) => editor.current?.[command]()}
              onOpenSettings={() => setSettings({ isOpen: true, page: SettingsPage.General })}
            >
              <InsertBar
                searchRef={search}
                isEnabled={isGood}
                arming={arming}
                isCarrying={carried !== null}
                onCarry={setCarried}
                pageActions={actions.pages}
                imageActions={actions.images}
              />
            </TopBar>
          </div>
          <StepList {...shared} transport={transport} actions={actions} stepActions={stepActions} />
          <main className="flex min-w-0 flex-col">
            <Canvas
              {...shared}
              transport={transport}
              page={page}
              editing={editing}
              isEditingNew={typing?.isNew ?? false}
              carried={carried}
              armed={arming.armed}
              menu={menu}
              onPress={() => {
                if (transport.isPlaying) rest();
                setNotice(null);
              }}
              onSelect={panel.openFormatOnSelect}
              onBegin={settle}
              onRefuse={(reason, together) => {
                if (reason) actions.refuse(reason, undefined, together);
                else setNotice(null);
              }}
              onPreview={setPreview}
              onFinish={(result) => {
                if (result.ids) setTyping(null);
                actions.finish(result);
              }}
              onAdd={arming.add}
              pages={actions.pages}
              images={actions.images}
              onDrawn={arming.drop}
              onOpenData={(row) => {
                setDataRow(row);
                panel.openFormat();
              }}
              onEdit={onEdit}
              onType={(words) => {
                const isDraft = isGood && editing && words !== null;
                const draft = isDraft ? actions.draft(editing, words) : null;
                void window.api.changeFigure(draft?.program.source ?? text);
              }}
              onEdited={(words, next) => {
                setTyping(next ? { id: next.id, isNew: false } : null);
                if (next) selection.select([next]);
                if (editing && words !== null) actions.editText(editing, words);
              }}
            />
            <Notice
              mistake={
                error && mistake !== null
                  ? t("Figure.errors.line", { line: lineAt(text, error.from), message: mistake })
                  : null
              }
              notice={notice}
            />
          </main>
          <SidePanel
            onOpen={panel.open}
            format={
              <FormatPanel {...panelProps} dataRow={dataRow} onDataShown={() => setDataRow(null)} />
            }
            animate={
              <AnimatePanel
                {...panelProps}
                playActions={playActions}
                onPlayStep={transport.playStep}
              />
            }
            code={<CodePane ref={editor} text={initialText} figure={figure} onUpdate={onUpdate} />}
          />
          <Timeline
            {...shared}
            transport={transport}
            zoom={zoom}
            actions={playActions}
            menu={
              play ? (
                <AnimationMenu
                  play={play}
                  steps={figure.stepLengths.length}
                  onPlayStep={() => transport.playStep(play.step)}
                  onMoveTo={playActions.moveTo}
                />
              ) : (
                menu()
              )
            }
            onZoom={zoomBy}
            onPickAnimation={panel.openAnimate}
            onRefuse={(isRefused) => {
              if (isRefused) actions.refuse("cannotRetime", play?.source);
              else setNotice(null);
            }}
            onPreview={setPreview}
          />
        </div>
        <SettingsDialog view={settings} onChange={setSettings} />
      </TooltipProvider>
    </CommandHandlers>
  );
}
