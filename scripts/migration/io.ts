import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { createHash, randomUUID } from "node:crypto";
export const root = resolve(process.env.MIGRATION_DIR || "data/migration");
export const origin = "https://andaluciaprops.es";
export const sleep = (ms: number) =>
  new Promise<void>((r) => setTimeout(r, ms));
export const sha = (input: Buffer | string) =>
  createHash("sha256").update(input).digest("hex");
export const arg = (key: string) => {
  const i = process.argv.indexOf("--" + key);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
export function bulkLimit(sample: number) {
  if (process.argv.includes("--all")) {
    if (!process.argv.includes("--authorized-full"))
      throw Error("Confirma el permiso del propietario con --authorized-full.");
    return Infinity;
  }
  const n = Number(arg("limit") ?? sample);
  if (!Number.isInteger(n) || n < 1 || n > 12)
    throw Error("La muestra admite entre 1 y 12 registros.");
  return n;
}
export async function save(file: string, value: unknown) {
  await mkdir(dirname(file), { recursive: true });
  const tmp = file + "." + randomUUID() + ".tmp";
  await writeFile(tmp, JSON.stringify(value, null, 2) + "\n");
  for (let attempt = 0; ; attempt++) {
    try {
      await rename(tmp, file);
      return;
    } catch (error) {
      // On Windows a reader or antivirus scan can briefly hold the previous checkpoint.
      if (
        process.platform !== "win32" ||
        attempt >= 7 ||
        !["EPERM", "EACCES", "EBUSY"].includes(
          (error as NodeJS.ErrnoException).code || "",
        )
      )
        throw error;
      await sleep(40 * 2 ** attempt);
    }
  }
}
export async function read<T>(file: string, initial: T): Promise<T> {
  try {
    return JSON.parse(
      (await readFile(file, "utf8")).replace(/^\uFEFF/, ""),
    ) as T;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return initial;
    throw e;
  }
}
export class AccessDenied extends Error {}
export class HttpError extends Error {
  constructor(
    readonly status: number,
    url: string,
  ) {
    super("HTTP " + status + " " + url);
  }
}
export function allowed(input: string, base = origin) {
  const u = new URL(input, base);
  const origins = [
    origin,
    ...(process.env.MIGRATION_MEDIA_ORIGINS || "").split(",").filter(Boolean),
  ];
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    !origins.includes(u.origin) ||
    /\/wp-admin(?:\/|$)|\/wc-logs\/|\/woocommerce_(uploads|transient_files)\//.test(
      u.pathname,
    ) ||
    u.searchParams.has("add-to-cart")
  )
    throw new AccessDenied(
      "URL fuera del ámbito autorizado: " + u.origin + u.pathname,
    );
  u.hash = "";
  return u;
}
let stopped = false;
let nextRequest = 0;
export async function retrieve(
  input: string,
  headers: Record<string, string> = {},
  redirects = 0,
): Promise<{ bytes: Buffer; headers: Headers }> {
  const url = allowed(input);
  if (redirects > 4) throw Error("Demasiadas redirecciones");
  if (Object.keys(headers).length && url.origin !== origin)
    throw new AccessDenied("Destino de credenciales no autorizado");
  for (let attempt = 0; attempt < 4; attempt++) {
    if (stopped)
      throw new AccessDenied("Lecturas detenidas por restricción del servidor");
    const scheduled = Math.max(Date.now(), nextRequest);
    nextRequest = scheduled + 650;
    await sleep(scheduled - Date.now());
    let response: Response;
    try {
      response = await fetch(url, {
        headers: {
          "User-Agent": "AndaluciaProps-CatalogMigration/1.0",
          ...headers,
        },
        redirect: "manual",
        signal: AbortSignal.timeout(30000),
      });
    } catch (e) {
      if (attempt === 3) throw e;
      await sleep(1200 * 2 ** attempt);
      continue;
    }
    if ([401, 403].includes(response.status)) {
      stopped = true;
      throw new AccessDenied(
        "Acceso restringido " + response.status + " " + url.pathname,
      );
    }
    if (response.status >= 300 && response.status < 400) {
      const loc = response.headers.get("location");
      if (!loc) throw Error("Redirección sin destino");
      return retrieve(allowed(loc, url.href).href, headers, redirects + 1);
    }
    if (response.status === 429 || response.status >= 500) {
      if (attempt === 3) {
        if (response.status === 429) {
          stopped = true;
          throw new AccessDenied("Límite persistente del servidor");
        }
        throw new HttpError(response.status, url.href);
      }
      const retry = response.headers.get("retry-after");
      const wait = retry
        ? Number.isFinite(Number(retry))
          ? Number(retry) * 1000
          : Date.parse(retry) - Date.now()
        : 0;
      if (wait > 120000) {
        stopped = true;
        throw new AccessDenied("El servidor solicita reanudar más tarde");
      }
      await sleep(Math.max(wait || 0, 1200 * 2 ** attempt));
      continue;
    }
    if (!response.ok) throw new HttpError(response.status, url.href);
    const chunks: Uint8Array[] = [];
    let size = 0;
    if (!response.body) throw Error("Respuesta vacía");
    const reader = response.body.getReader();
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.length;
      if (size > 48 * 1024 * 1024) {
        await reader.cancel();
        throw Error("Recurso supera 48 MiB");
      }
      chunks.push(part.value);
    }
    return { bytes: Buffer.concat(chunks), headers: response.headers };
  }
  throw Error("Se agotaron los reintentos");
}
export type Photo = { url: string; alt: string | null };
export type Category = {
  key: string;
  originalId: number | null;
  name: string;
  slug: string;
  parent: string | null;
  sourceUrl: string | null;
  image: Photo | null;
};
export type RecordProduct = {
  key: string;
  originalId: number | null;
  name: string;
  slug: string;
  sku: string | null;
  sourceUrl: string | null;
  description: string | null;
  shortDescription: string | null;
  categories: string[];
  tags: string[];
  attributes: Record<string, string[]>;
  dimensions: Record<string, string> | null;
  quantity: number | null;
  price: unknown;
  images: Photo[];
};
export type Manifest = {
  kind: "products" | "categories" | "portfolio" | "corporate" | "branding";
  owner: string;
  sku: string | null;
  url: string;
  alt: string | null;
  position: number;
  originalName: string;
  localPath: string | null;
  sha256: string | null;
  width: number | null;
  height: number | null;
  format: string | null;
  bytes: number | null;
  status: "pending" | "ok" | "duplicate" | "error";
  imported: boolean;
  error: string | null;
};
