import { z } from "zod";

import type { PageIssueCode } from "../presenting/constants";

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

export const authoringCommandChannel = "authoring:command";

export const figureReloadedChannel = "authoring:reloaded";
