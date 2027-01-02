export enum AuthoringCommand {
  Undo = "undo",
  Redo = "redo",
}

export enum ImageIssueCode {
  NotPicture = "notPicture",
  TooLarge = "tooLarge",
  Unreadable = "unreadable",
}

export const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
export const MAX_IMAGE_PIXELS = 50_000_000;
export const IMAGES_ARGUMENT = "--images-at=";
