import { fitImage, type NewObject, ObjectKind, type Point } from "@present/figure";
import { ImageIssueCode } from "@shared/features/authoring/constants";
import type { AddedImage, ChosenImage } from "@shared/features/authoring/ipc";
import { locale } from "@shared/i18n/messages";
import { useTranslations } from "use-intl";

import { imageNamed, loadImages } from "@/features/slide/images";

import { useLatest } from "./use-latest";
import type { OutcomesOptions } from "./use-outcomes";

type Refused = { file: string; issue: ImageIssueCode };

export type ImageActions = ReturnType<typeof useImageActions>;

const list = new Intl.ListFormat(locale);

export function useImageActions(
  { onNotice }: Pick<OutcomesOptions, "onNotice">,
  onAdd: (made: readonly NewObject[], at?: Point) => void,
) {
  const t = useTranslations("Authoring.imageIssues");

  const finish = useLatest(
    (made: readonly NewObject[], refused: readonly Refused[], at?: Point) => {
      if (made.length > 0) onAdd(made, at);
      if (refused.length === 0) return;
      const byIssue = Map.groupBy(refused, ({ issue }) => issue);
      const reasons = Array.from(byIssue, ([issue, each]) =>
        t(issue, { files: list.format(each.map(({ file }) => `"${file}"`)), count: each.length }),
      );
      onNotice(reasons.join(" "));
    },
  );

  const addAll = async (adding: Promise<readonly ChosenImage[]>, at?: Point) => {
    const measured = await Promise.all((await adding).map(measure));
    finish(
      measured.filter((each) => "kind" in each),
      measured.filter((each) => "issue" in each),
      at,
    );
  };

  return {
    choose: () => void addAll(window.api.chooseImages()),
    add: (files: readonly File[], at?: Point) => void addAll(Promise.all(files.map(send)), at),
  };
}

async function send(file: File): Promise<ChosenImage> {
  const added: AddedImage = await window.api.addImage(file);
  return { ...added, file: file.name };
}

async function measure(added: ChosenImage): Promise<NewObject | Refused> {
  if ("issue" in added) return added;
  const { file, name } = added;
  await loadImages([name]);
  const image = imageNamed(name) ?? ImageIssueCode.Unreadable;
  if (!(image instanceof HTMLImageElement)) return { file, issue: image };
  const { naturalWidth: width, naturalHeight: height } = image;
  if (width * height === 0) return { file, issue: ImageIssueCode.Unreadable };
  return { kind: ObjectKind.Image, contents: name, settings: fitImage(width, height) };
}
