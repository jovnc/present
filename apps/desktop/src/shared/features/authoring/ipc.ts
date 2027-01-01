import { z } from "zod";

export const getFigureChannel = "authoring:get";
export const getFigureArgs = z.tuple([]);

export const changeFigureChannel = "authoring:change";
export const changeFigureArgs = z.tuple([z.string()]);

export const presentFigureChannel = "authoring:present";
export const presentFigureArgs = z.tuple([]);

export const authoringCommandChannel = "authoring:command";

export const figureReloadedChannel = "authoring:reloaded";
