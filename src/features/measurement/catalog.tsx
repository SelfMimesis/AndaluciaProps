"use client";
import { useEffect, useRef } from "react";
import type { Query } from "@/features/catalog/model";
import { choice, track } from "./browser";
import { categories, type Filter } from "./policy";

export function CatalogMeasurement({
  query,
  total,
  root = "",
}: {
  query: Query;
  total: number;
  root?: string;
}) {
  const previous = useRef<Query | null>(null);
  const recorded = useRef("");
  useEffect(() => {
    if (recorded.current !== root) recorded.current = "";
    function count() {
      if (!root || recorded.current === root || !choice()?.ga) return;
      recorded.current = root;
      void fetch("/api/catalogo/visitas", {
        method: "POST",
        headers: { "x-category": encodeURIComponent(root) },
        credentials: "omit",
        referrerPolicy: "no-referrer",
      }).catch(() => {});
    }
    count();
    window.addEventListener("ap-consent-changed", count);
    return () => window.removeEventListener("ap-consent-changed", count);
  }, [root]);
  useEffect(() => {
    const old = previous.current;
    previous.current = query;
    if (query.q && query.q !== old?.q)
      track({
        name: "catalog_search",
        results: !total
          ? "none"
          : total <= 10
            ? "1-10"
            : total <= 50
              ? "11-50"
              : "51+",
      });
    function filter(key: Filter, current: string, before = "") {
      if (current === before) return;
      const root = (current || before).split(" / ")[0];
      track({
        name: "catalog_filter",
        filter: key,
        action: current ? "apply" : "clear",
        category:
          key === "category" && Object.hasOwn(categories, root)
            ? categories[root]
            : undefined,
      });
    }
    filter("category", query.category, old?.category);
    filter("tags", query.tags.join("|"), old?.tags.join("|"));
    filter("dates", query.pickup + query.due, old ? old.pickup + old.due : "");
    filter(
      "order",
      query.sort === "name" ? "name" : "",
      old?.sort === "name" ? "name" : "",
    );
    const facets: Record<string, Filter> = {
      Color: "colour",
      Material: "material",
      "Estilo / Época": "period",
      "Género cinematográfico": "genre",
    };
    for (const key of new Set([
      ...Object.keys(query.facets),
      ...Object.keys(old?.facets || {}),
    ])) {
      filter(
        Object.hasOwn(facets, key) ? facets[key] : "other",
        (query.facets[key] || []).join("|"),
        (old?.facets[key] || []).join("|"),
      );
    }
  }, [query, total]);
  return null;
}
