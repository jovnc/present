import { pathToFileURL } from "node:url";

import { net, protocol, session } from "electron";

import { IMAGE_SCHEME, imageAt } from "../images/image-hosts";
import { fileAt, PAGE_SCHEME } from "./page-files";
import { PRESENTING_PAGES } from "./presenting-page";

export function registerPageScheme() {
  protocol.registerSchemesAsPrivileged([
    { scheme: IMAGE_SCHEME, privileges: { standard: true, secure: true } },
    {
      scheme: PAGE_SCHEME,
      privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true },
    },
  ]);
}

export function servePages() {
  session.defaultSession.protocol.handle(IMAGE_SCHEME, (request) => imageAt(request.url));
  session.fromPartition(PRESENTING_PAGES).protocol.handle(PAGE_SCHEME, async (request) => {
    const file = await fileAt(request.url);
    if (file === null) return new Response(null, { status: 404 });
    return net.fetch(pathToFileURL(file).href, { headers: request.headers });
  });
}
