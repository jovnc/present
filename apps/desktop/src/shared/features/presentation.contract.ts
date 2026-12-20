import { z } from "zod";

export const getPresentationChannel = "presentation:get";
export const getPresentationArgs = z.tuple([]);

export const showPageChannel = "presentation:show-page";
export const showPageArgs = z.tuple([z.string().nullable()]);

export const closePresentationChannel = "presentation:close";
export const closePresentationArgs = z.tuple([]);
