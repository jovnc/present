import { z } from "zod";

import type { PageIssueCode } from "../presenting/constants";
import type { ImageIssueCode } from "./constants";

export const getFigureChannel = "authoring:get";
export const getFigureArgs = z.tuple([]);

export const changeFigureChannel = "authoring:change";
export const changeFigureArgs = z.tuple([z.string()]);

export const presentFigureChannel = "authoring:present";
export const presentFigureArgs = z.tuple([z.number().int().nonnegative()]);

export type NamedPage = { page: string; issue: PageIssueCode | null };

export const choosePageChannel = "authoring:choose-page";
export const choosePageArgs = z.tuple([]);

export const namePageChannel = "authoring:name-page";
export const namePageArgs = z.tuple([z.string().min(1)]);

export const chooseImagesChannel = "authoring:choose-images";
export const chooseImagesArgs = z.tuple([]);

export const addImageChannel = "authoring:add-image";
export const addImageArgs = z.tuple([z.string(), z.instanceof(ArrayBuffer), z.string()]);
export type AddedImage = { name: string } | { issue: ImageIssueCode };
export type ChosenImage = AddedImage & { file: string };

export const imageVersionsChannel = "authoring:image-versions";
export const imageVersionsArgs = z.tuple([z.string(), z.array(z.string())]);

export const markCopiedChannel = "authoring:mark-copied";
export const markCopiedArgs = z.tuple([z.string()]);

export const bringImagesChannel = "authoring:bring-images";
export const bringImagesArgs = z.tuple([z.string()]);

export const authoringCommandChannel = "authoring:command";

export const figureReloadedChannel = "authoring:reloaded";
