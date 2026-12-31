import { VitePlugin } from "@electron-forge/plugin-vite";
import { Listr } from "listr2";

import config from "./forge.config.ts";

const vite = config.plugins?.find((plugin) => plugin instanceof VitePlugin);
if (!vite) throw new Error("forge.config.ts doesn't use the Vite plugin");

vite.setDirectories(import.meta.dirname);
const hooks = [vite.getHooks().prePackage ?? []].flat();
if (hooks.length === 0) throw new Error("The Vite plugin no longer bundles before packaging");

await new Listr(
  hooks.map((hook) => ({
    title: "Building the app's bundles",
    task: async (_context, task) => {
      const bundles: unknown = await Reflect.apply(hook, task, []);
      return bundles;
    },
  })),
).run();
