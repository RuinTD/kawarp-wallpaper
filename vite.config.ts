import fs from "node:fs/promises";
import path from "node:path";

import { createJimp } from "@jimp/core";
import png from "@jimp/wasm-png";
import svg from "@jimp/wasm-svg";
import { defineConfig } from "vite";
import { wallpaperEnginePlugin } from "wallpaper-engine/plugin";

import { myProperties } from "./src/properties.ts";

export const Jimp = createJimp({
  formats: [png, svg],
});

async function convertSvgToPng(svgPath: string): Promise<Buffer> {
  const img = await Jimp.read(svgPath);
  return await img.getBuffer("image/png");
}

export default defineConfig({
  base: "",
  plugins: [
    wallpaperEnginePlugin({
      title: "Art Shader Wallpaper",
      metadataFile: "metadata.json",
      supportsAudioProcessing: true,
      properties: myProperties,
      projectLink: {
        name: "kawarp-wallpaper",
      },
    }),
    {
      name: "pride-svgs-to-png",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          void (async () => {
            if (req.url?.startsWith("/flags/") && req.url.endsWith(".png")) {
              const svgName =
                decodeURIComponent(path.basename(req.url, ".png")) + ".svg";
              const svgPath = path.join(process.cwd(), "src", "flags", svgName);

              try {
                const buffer = await convertSvgToPng(svgPath);
                res.setHeader("Content-Type", "image/png");
                return res.end(buffer);
              } catch {
                //
              }
            }
            next();
          })();
        });
      },
      async buildStart() {
        // Only run in build mode (skip in dev mode)
        if (this.meta.watchMode) return;

        const inDir = path.join("src", "flags");

        try {
          const entries = await fs.readdir(inDir, { withFileTypes: true });

          for (const entry of entries) {
            if (!entry.isFile() || !entry.name.endsWith(".svg")) continue;

            const pngName = entry.name.replace(/\.svg$/, ".png");
            const svgPath = path.join(inDir, entry.name);

            const pngBuffer = await convertSvgToPng(svgPath);
            this.emitFile({
              type: "asset",
              fileName: `flags/${pngName}`,
              source: pngBuffer,
            });
          }
        } catch {
          this.warn(`Could not read SVG directory: ${inDir}`);
        }
      },
    },
  ],
});
