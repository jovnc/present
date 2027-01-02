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
export const IMAGES_ARGUMENT = "--images-at=";
