export { editsBetween } from "./editing/code/diff";
export { objectsMadeOn, stepForLine } from "./editing/code/steps";
export { type Suggestion, SuggestionGroup, suggestionsAt } from "./editing/code/suggest";
export { type Edit } from "./editing/program/edits";
export { type NewObject, valuesOf } from "./editing/program/write";
export { addPage, type PageAdded, PageRefusal } from "./editing/pages/add-page";
export { pageAddress, pageTitle } from "./editing/pages/address";
export { type Arrival, changeAddress, changeArrival } from "./editing/pages/change-page";
export { aimCamera, cameraAt, changeMotion } from "./editing/pages/camera";
export { removePage } from "./editing/pages/remove-page";
export { pageAt, type PageShowing, pagesIn } from "./editing/pages/showing";
export { animateObjects, animationsFor } from "./editing/slide/steps/animations";
export {
  type Alignment,
  alignObjects,
  layerFor,
  type Mover,
  moverFor,
  scaleObjects,
  spreadObjects,
  type Together,
  unitsIn,
} from "./editing/slide/changing/arrange";
export {
  edgeAt,
  knobsOf,
  type Label,
  numbersAt,
  partsOf,
  rowAt,
  valuesDragged,
} from "./editing/slide/changing/chart-knobs";
export { copyObjects, pasteObjects, writeOut } from "./editing/slide/adding/copies";
export {
  addLine,
  type Changed,
  changeRows,
  changeValues,
  type DataRow,
  LineKind,
  removeLine,
} from "./editing/slide/changing/data";
export { dropAt, type Move, snapBy, tidyBy } from "./editing/slide/moving/drops";
export {
  changesEarlier,
  goneFromStep,
  inEveryStep,
  onlyFromStep,
} from "./editing/slide/steps/from-step";
export { fitImage } from "./editing/slide/adding/images";
export { imagesIn, renameImage } from "./editing/slide/changing/images";
export { groupObjects, ungroupObjects } from "./editing/slide/adding/groups";
export { type Grip, type Guide, snapMove, snapResize } from "./editing/slide/moving/guides";
export {
  type Addition,
  addObject,
  addObjects,
  addStep,
  objectsMadeIn,
  stepsPlaying,
} from "./editing/slide/adding/insert";
export { joinEnd, joinObjects, type LineEnd, moveEnd } from "./editing/slide/adding/lines";
export { MoveRefusal, planMoves } from "./editing/slide/moving/plan-move";
export {
  boxesTouch,
  boxFrom,
  firstAlong,
  GRID,
  nearestTo,
  onGrid,
  onSlide,
} from "./editing/slide/moving/places";
export { linesJoining, removeObjects } from "./editing/slide/adding/remove";
export { changeSetting, type Setup } from "./editing/slide/changing/settings";
export { resizeObject } from "./editing/slide/changing/sizes";
export { rotationDragged } from "./editing/slide/changing/turns";
export { type Setting, settingOf, type SettingValue } from "./editing/slide/changing/ways";
export { shapeBetween } from "./editing/slide/moving/shape-between";
export { changeStyle, type Style, styleOf } from "./editing/slide/changing/styles";
export { haveSame, unitsAround } from "./editing/slide/moving/units";
export { moveStep } from "./editing/timeline/move-step";
export {
  changePlay,
  type PlaySetting,
  playSettings,
  replacePlay,
} from "./editing/timeline/play-settings";
export {
  type ChangedPlay,
  isInStep,
  type Play,
  playNear,
  playsOf,
  type Retimed,
  type Stretch,
  type Timing,
  type Track,
  tracksOf,
} from "./editing/timeline/plays";
export { removePlay, removeStep } from "./editing/timeline/remove";
export { retimer } from "./editing/timeline/retime";
export { type FigureError, FigureErrorCode } from "./errors";
export { hasTypedWords, isOnlyWords, takesColor, takesTyping } from "./objects/abilities";
export {
  type Box,
  CODE_LINE_HEIGHT,
  LABEL_HEIGHT,
  labelsOf,
  LINE_HEIGHT,
  type Measure,
  onCircle,
  SLIDE_BOX,
  union,
} from "./objects/boxes";
export { type Blend, type Drawn, frameAt, inOrder, seenIn } from "./animation/frame";
export { findIcons, type IconName, iconNodesOf } from "./objects/icons";
export { bendToward, between, type Curve, isLine } from "./objects/lines";
export { FigureObject, type Moment } from "./objects/object";
export { labelShift, outlineOf } from "./objects/outlines";
export { plotPoints, type PlotShape } from "./objects/plot-points";
export { type FlagName, type NumberName } from "./objects/properties";
export { type End, type Lettering, type Lines, ObjectKind, type Shape } from "./objects/shape";
export { hasOutline, type OutlinedKind } from "./objects/shapes";
export {
  CENTER as SLIDE_CENTER,
  Color,
  isHex,
  type Paint,
  type Point,
  Side,
  SLIDE_HEIGHT,
  SLIDE_WIDTH,
} from "./objects/slide";
export { rotationOf, turned, withinTurn } from "./objects/turning";
export { LONGEST_STEP } from "./animation/timeline";
export { fitLabel, fitWords, roomIn } from "./objects/words";
export type { AnimationName } from "./language/animations";
export type { MakeableKind } from "./language/catalogue";
export { settingsOf } from "./language/settings";
export { wholeOf } from "./language/moving";
export {
  CameraMotion,
  type CameraTarget,
  PageEntrance,
  type PageMoves,
  WEB_PAGE,
} from "./language/pages";
export type { Signature } from "./language/signature";
export { type WebPage, WHOLE } from "./language/values";
export { blankFigure, type Figure, runFigure } from "./run";
export type { Span } from "./syntax/tree";
