import "server-only";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { seasonFaces } from "./season-reference";

// The trial is an opt-in runtime resource, outside Next's bundled font assets.
const directory = process.env.AP_IDENTITY_REFERENCE_DIR;

export function hasSeasonReference() {
  return (
    !!directory &&
    seasonFaces.every((face) => existsSync(path.join(directory, face.file)))
  );
}

export async function referenceResponse(asset: string) {
  const face = seasonFaces.find((item) => item.file === asset);
  if (!directory || !face || !hasSeasonReference())
    return new Response(null, { status: 404 });
  return new Response(
    new Uint8Array(await readFile(path.join(directory, face.file))),
    {
      headers: {
        "Content-Type": "font/woff2",
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    },
  );
}
