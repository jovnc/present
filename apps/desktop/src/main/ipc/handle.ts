import { ipcMain } from "electron";
import type { z } from "zod";

import { rendererUrl } from "../renderer-url";
import { isTrustedUrl } from "./trusted-url";

export function handle<ArgsSchema extends z.ZodTuple>(
  channel: string,
  argsSchema: ArgsSchema,
  handler: (...args: z.infer<ArgsSchema>) => unknown,
) {
  ipcMain.handle(channel, (event, ...rawArgs) => {
    if (!isTrustedUrl(event.senderFrame?.url ?? "", rendererUrl)) {
      throw new Error(`Rejected ${channel} from an untrusted sender`);
    }
    return handler(...argsSchema.parse(rawArgs));
  });
}
