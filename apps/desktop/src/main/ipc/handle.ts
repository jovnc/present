import { ipcMain, type WebContents } from "electron";
import type { z } from "zod";

import { isTrustedUrl } from "../lib/renderer-url";

export function handle<ArgsSchema extends z.ZodTuple>(
  channel: string,
  argsSchema: ArgsSchema,
  handler: (...args: [...z.infer<ArgsSchema>, sender: WebContents]) => unknown,
) {
  ipcMain.handle(channel, (event, ...rawArgs) => {
    if (!isTrustedUrl(event.senderFrame?.url ?? "")) {
      throw new Error(`Rejected ${channel} from an untrusted sender`);
    }
    return handler(...argsSchema.parse(rawArgs), event.sender);
  });
}
