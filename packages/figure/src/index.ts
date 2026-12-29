export { editsBetween } from "./editing/code/diff";
export { stepForLine } from "./editing/code/steps";
export { type Suggestion, SuggestionGroup, suggestionsAt } from "./editing/code/suggest";
export { type NewObject } from "./editing/program/write";
export { animateObjects, animationsFor } from "./editing/slide/animations";
export {
  type Alignment,
  alignObjects,
  layerFor,
  scaleObjects,
  spreadObjects,
  unitsIn,
} from "./editing/slide/arrange";
export { copyObjects, pasteObjects } from "./editing/slide/copies";
export {
  addLine,
  type Changed,
  changeLabels,
  changeValues,
  LineKind,
  removeLine,
} from "./editing/slide/data";
export { dropAt, type Move, snapBy, tidyBy } from "./editing/slide/drops";
export { onlyFromStep } from "./editing/slide/from-step";
export { groupObjects, ungroupObjects } from "./editing/slide/groups";
export { addObject, addStep, stepsPlaying } from "./editing/slide/insert";
export { joinEnd, joinObjects, type LineEnd, moveEnd } from "./editing/slide/lines";
export { type MovePlan, MoveRefusal, planMoves } from "./editing/slide/plan-move";
export { linesJoining, removeObjects } from "./editing/slide/remove";
export {
  changeSetting,
  resizeObject,
  type Setting,
  type SettingValue,
  type Setup,
} from "./editing/slide/settings";
export { type FigureError, FigureErrorCode } from "./errors";
export {
  type Box,
  CODE_LINE_HEIGHT,
  Face,
  LABEL_HEIGHT,
  labelsOf,
  LINE_HEIGHT,
  type Measure,
  onCircle,
  SLIDE_BOX,
  union,
} from "./figure/boxes";
export { type Blend, type Drawn, frameAt, inOrder } from "./figure/frame";
export { findIcons, type IconName, iconNodesOf } from "./figure/icons";
export { between, type Curve } from "./figure/lines";
export { type Moment } from "./figure/object";
export { CORNERS } from "./figure/outlines";
export { type Lines, ObjectKind, type Shape } from "./figure/shape";
export {
  Color,
  isHex,
  type Paint,
  type Point,
  Side,
  SLIDE_HEIGHT,
  SLIDE_WIDTH,
} from "./figure/slide";
export { fitLabel, fitWords } from "./figure/words";
export type { AnimationName, MakeableKind } from "./language/catalogue";
export type { Signature } from "./language/signature";
export { blankFigure, type Figure, runFigure } from "./run";
export type { Span } from "./syntax/tree";
