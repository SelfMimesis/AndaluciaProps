"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ProductCard, type CatalogCardProduct } from "./cards";
import { CatalogSkeletonCards } from "./page-skeleton";
import { type Query, catalogUrl } from "@/features/catalog/model";
import s from "./catalog.module.css";

type Batch = { cards: (CatalogCardProduct & { page: number })[]; more: boolean };
type CatalogResponse = { products: CatalogCardProduct[]; more: boolean };
type Stream = Batch & { page: number };
// Retain the most recent list so returning from a product can restore its scroll position.
let recent: { identity: string; stream: Stream } | undefined;

function useCatalogGrid() {
  const grid = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = grid.current;
    if (!root) return;
    let timer: number;
    const moving = () => {
      if (!root.hasAttribute("data-scrolling")) root.setAttribute("data-scrolling", "");
      clearTimeout(timer);
      timer = window.setTimeout(() => root.removeAttribute("data-scrolling"), 150);
    };
    window.addEventListener("scroll", moving, { passive: true });
    return () => {
      window.removeEventListener("scroll", moving);
      clearTimeout(timer);
      root.removeAttribute("data-scrolling");
    };
  }, []);

  useEffect(() => {
    const root = grid.current;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (!root || !window.IntersectionObserver || connection?.saveData) return;
    // Prepare the actual thumbnails. Never retain a second decoded copy or a full batch.
    const pending = new Set<HTMLImageElement>();
    let active = 0;
    const drain = () => {
      for (const image of pending) {
        if (active >= 4) break;
        pending.delete(image);
        near.unobserve(image);
        if (!image.isConnected || image.complete) continue;
        image.loading = "eager";
        active++;
        const done = () => { active--; drain(); };
        image.decode().then(done, done);
      }
    };
    const near = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const image = entry.target as HTMLImageElement;
        if (entry.isIntersecting) pending.add(image);
        else pending.delete(image);
      }
      drain();
    }, { rootMargin: `0px 0px ${Math.min(innerHeight, 1200)}px` });
    const watch = (node: Element) => {
      node.querySelectorAll<HTMLImageElement>(".productphoto img").forEach(image => {
        if (!image.complete) near.observe(image);
      });
    };
    watch(root);
    const batches = new MutationObserver(records => {
      for (const record of records)
        for (const node of record.addedNodes) if (node instanceof Element) watch(node);
    });
    batches.observe(root, { childList: true });
    return () => {
      batches.disconnect();
      near.disconnect();
      pending.clear();
    };
  }, []);
  return grid;
}

export function CatalogStream({
  children,
  ids,
  url,
  firstPage,
  query,
  localMedia,
  more,
}: {
  children: ReactNode;
  ids: string[];
  url: string;
  firstPage: number;
  query: Query;
  localMedia: boolean;
  more: boolean;
}) {
  const identity = JSON.stringify([url, ids, more]);
  const grid = useCatalogGrid();
  const [stream, setStream] = useState<Stream>(() =>
    recent?.identity === identity
      ? recent.stream
      : {
          cards: [],
          page: firstPage,
          more,
        },
  );
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const sentinel = useRef<HTMLDivElement>(null);
  const request = useRef<symbol | null>(null);
  const buffer = useRef<{
    page: number;
    promise: Promise<CatalogResponse>;
    abort: AbortController;
  } | null>(null);
  const prepare = useCallback(
    (page: number): Promise<CatalogResponse> => {
      if (buffer.current?.page === page) return buffer.current.promise;
      const abort = new AbortController();
      const promise = fetch(
        catalogUrl(query, { page }).replace("/catalogo", "/api/catalogo"),
        { signal: abort.signal },
      ).then((response) => {
        if (!response.ok) throw Error("Error de carga");
        return response.json();
      });
      buffer.current = { page, promise, abort };
      return promise;
    },
    [query],
  );
  useLayoutEffect(() => {
    if (recent?.identity !== identity) recent = undefined;
    return () => {
      request.current = null;
      buffer.current?.abort.abort();
      buffer.current = null;
    };
  }, [identity]);
  const next = useCallback(async () => {
    if (request.current || !stream.more) return;
    const token = Symbol();
    request.current = token;
    setStatus("loading");
    try {
      const page = stream.page + 1;
      const batch = await prepare(page);
      if (request.current !== token) return;
      const seen = new Set([...ids, ...stream.cards.map((item) => item.id)]);
      const updated = {
        page,
        more: batch.more,
        cards: [
          ...stream.cards,
          ...batch.products.filter((item) => !seen.has(item.id)).map(item => ({ ...item, page })),
        ],
      };
      recent = { identity, stream: updated };
      setStream(updated);
      setStatus("idle");
    } catch {
      if (request.current === token) {
        buffer.current = null;
        setStatus("error");
      }
    } finally {
      if (request.current === token) request.current = null;
    }
  }, [identity, ids, stream, prepare]);
  useEffect(() => {
    if (
      !sentinel.current ||
      status !== "idle" ||
      !stream.more ||
      !window.IntersectionObserver
    )
      return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void next();
      },
      { rootMargin: `0px 0px ${innerHeight}px` },
    );
    observer.observe(sentinel.current);
    const ahead = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void prepare(stream.page + 1).catch(() => {});
      },
      { rootMargin: `0px 0px ${innerHeight * 2}px` },
    );
    ahead.observe(sentinel.current);
    return () => {
      observer.disconnect();
      ahead.disconnect();
    };
  }, [next, status, stream.more, stream.page, prepare]);
  return (
    <>
      <div className={s.grid} ref={grid} data-catalog-grid="">
        {children}
        {stream.cards.map((item) => (
          <ProductCard
            key={item.id}
            product={item}
            query={{ ...query, page: item.page }}
            localMedia={localMedia}
          />
        ))}
        {status === "loading" && <CatalogSkeletonCards count={6} />}
      </div>
      {stream.more && (
        <div
          ref={sentinel}
          className={s.loadMore}
          data-catalog-pending=""
          aria-live="polite"
        >
          {status === "loading" ? (
            "Cargando piezas…"
          ) : (
            <button type="button" onClick={next}>
              {status === "error" ? "Reintentar la carga" : "Cargar más piezas"}
            </button>
          )}
        </div>
      )}
    </>
  );
}
