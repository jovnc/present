import { getAppInfoArgs, getAppInfoChannel } from "#shared/features/app-info.contract";

import { handle } from "../../ipc/handle";
import { getAppInfo } from "./app-info.service";

export function registerAppInfoIpc() {
  handle(getAppInfoChannel, getAppInfoArgs, getAppInfo);
}
