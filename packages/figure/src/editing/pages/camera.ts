import { CameraMotion, type CameraTarget } from "../../language/pages";
import { WebPage } from "../../language/values";
import { Side } from "../../objects/slide";
import { type Figure, runProgram } from "../../run";
import { isSpan } from "../program/blocks";
import { argumentOf, callAt, statementAt } from "../program/calls";
import { edited, insertAt, writeNumber } from "../program/edits";
import { pathTo } from "../program/names";
import { NO_PAGE_MOVES } from "../program/pages";
import { additionsIn } from "../slide/adding/insert";
import { namesFor } from "./add-page";
import { changesOnlyPages, pageAt, pagesIn } from "./showing";

const PARAMETER = "target";

export function cameraAt(
  { pageMoves }: Figure,
  step: number,
): { target: CameraTarget; motion: CameraMotion | null } {
  const from = pageMoves.findLastIndex(
    ({ entering, camera }, index) => index <= step && (entering ?? camera),
  );
  const camera = pageMoves[from]?.camera;
  return {
    target: camera?.target ?? Side.Top,
    motion: (from === step && camera?.motion) || null,
  };
}

export function aimCamera(figure: Figure, step: number, target: CameraTarget): Figure | null {
  const { program, pageMoves } = figure;
  const move = pageMoves[step];
  if (!move?.camera) return cameraAdded(figure, step, target);
  const argument = argumentOf(program, move.camera.source, PARAMETER, [PARAMETER])?.value;
  if (!argument) return null;
  const { from, to } = argument;
  const next = edited(figure, [{ from, to, insert: writeTarget(target) }]);
  const aimed = pageMoves.with(step, { ...move, camera: { ...move.camera, target } });
  return changesOnlyPages(figure, next, aimed) ? next : null;
}

export function changeMotion(figure: Figure, step: number, motion: CameraMotion): Figure | null {
  const { program, pageMoves } = figure;
  const move = pageMoves[step];
  const call = move?.camera && callAt(program, move.camera.source);
  const verb = call?.firstChild?.getChild("PropertyName");
  if (!move?.camera || !verb) return null;
  const next = edited(figure, [{ from: verb.from, to: verb.to, insert: `${motion}_to` }]);
  const changed = pageMoves.with(step, { ...move, camera: { ...move.camera, motion } });
  return changesOnlyPages(figure, next, changed) ? next : null;
}

function cameraAdded(figure: Figure, step: number, target: CameraTarget): Figure | null {
  const showing = pageAt(figure, step);
  if (!showing) return null;
  const { page, source, callers } = showing;
  const motion = showing.step === step ? CameraMotion.Jump : CameraMotion.Zoom;
  const pageMoves = figure.pageMoves.with(step, {
    ...(figure.pageMoves[step] ?? NO_PAGE_MOVES),
    camera: { page, motion, target, source, callers },
  });
  for (const named of [figure, ...pageNamed(figure, page)]) {
    for (const path of pathsTo(named, pagesIn(figure).indexOf(page), step)) {
      const line = `${path}.${motion}_to(${writeTarget(target)})`;
      for (const { figure: next } of additionsIn(named, step, line)) {
        if (changesOnlyPages(figure, next, pageMoves)) return next;
      }
    }
  }
  return null;
}

function pageNamed(figure: Figure, page: WebPage): Figure[] {
  const statement = statementAt(figure.program, page.made.call);
  if (statement?.name !== "ExpressionStatement") return [];
  return namesFor(figure, page.name).flatMap((name) => {
    const named = edited(figure, [insertAt(statement.from, `${name} = `)]);
    return changesOnlyPages(figure, named, figure.pageMoves) ? [named] : [];
  });
}

function pathsTo(figure: Figure, index: number, step: number): Set<string> {
  const page = pagesIn(figure)[index];
  if (!page) return new Set();
  const { names } = runProgram(figure.program, figure.measure, { lastStep: step });
  const own = [...names].flatMap(([name, value]) => {
    const isPage =
      value instanceof WebPage &&
      value.name === page.name &&
      value.made.step === page.made.step &&
      isSpan(value.made.call, page.made.call);
    return isPage ? [name] : [];
  });
  const path = pathTo(page, figure.names);
  return new Set([...own, ...(path === null ? [] : [path])]);
}

function writeTarget(target: CameraTarget): string {
  if (typeof target === "string") return target;
  const { x, y, width, height } = target;
  const numbers = [x, y, width, ...(height === undefined ? [] : [height])];
  return `(${numbers.map(writeNumber).join(", ")})`;
}
