import { pathToFileURL } from "node:url";

import { net, protocol, session } from "electron";

import { fileAt, PAGE_SCHEME } from "./page-files";
import { PRESENTING_PAGES } from "./presenting-page";

export function registerPageScheme() {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: PAGE_SCHEME,
      privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true },
    },
  ]);
}

export function servePages() {
  session.fromPartition(PRESENTING_PAGES).protocol.handle(PAGE_SCHEME, async (request) => {
    const file = await fileAt(request.url);
    if (file === null) return new Response(null, { status: 404 });
    return net.fetch(pathToFileURL(file).href, { headers: request.headers });
  });
}
