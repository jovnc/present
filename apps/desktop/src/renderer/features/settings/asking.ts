import type { CommandName } from "@/features/commands/commands";

export enum AskingKind {
  Listening = "listening",
  Taken = "taken",
}

export type Asking =
  | { kind: AskingKind.Listening; refused: string | null }
  | { kind: AskingKind.Taken; keys: string; owner: CommandName };
