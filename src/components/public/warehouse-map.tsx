"use client";

import { useEffect, useRef } from "react";
import type { Map as VectorMap, StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

const style: StyleSpecification = {
  version: 8,
  sources: { region: { type: "vector", url: "https://tiles.openfreemap.org/planet" } },
  layers: [
    { id: "land", type: "background", paint: { "background-color": "#263b30" } },
    { id: "fields", type: "fill", source: "region", "source-layer": "landuse", paint: { "fill-color": "#304638" } },
    { id: "vegetation", type: "fill", source: "region", "source-layer": "landcover", paint: { "fill-color": "#405342" } },
    { id: "water", type: "fill", source: "region", "source-layer": "water", paint: { "fill-color": "#162f30" } },
    { id: "buildings", type: "fill", source: "region", "source-layer": "building", paint: { "fill-color": "#465546" } },
    { id: "roads", type: "line", source: "region", "source-layer": "transportation",
      filter: ["==", ["geometry-type"], "LineString"],
      paint: { "line-color": "#74836a", "line-opacity": 0.8,
        "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.65, 15, 2, 18, 5] } }
  ],
};

export function WarehouseMap({ latitude, longitude, href, className }: {
  latitude: number; longitude: number; href: string; className: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let active = true;
    let map: VectorMap | undefined;
    const observer = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      try {
        const { Map, Marker, NavigationControl } = await import("maplibre-gl");
        if (!active) return;
        map = new Map({ container: element, center: [longitude, latitude], zoom: 14.8,
          style, scrollZoom: false, dragRotate: false, pitchWithRotate: false,
          attributionControl: { compact: true } });
        map.jumpTo({ padding: { top: element.clientHeight * .42, bottom: 0, left: 0, right: 0 } });
        map.addControl(new NavigationControl({ showCompass: false }), "bottom-right");
        const pin = document.createElement("a");
        pin.href = href;
        pin.setAttribute("aria-label", "Andalucía Props · Google Maps");
        pin.className = "warehouse-map-pin";
        new Marker({ element: pin, anchor: "bottom" }).setLngLat([longitude, latitude]).addTo(map);
        map.once("load", () => { if (active) element.dataset.ready = ""; });
      } catch {
        // Directions remain available if WebGL or the module fails.
        map?.remove();
        map = undefined;
      }
    }, { rootMargin: "200px" });
    observer.observe(element);
    return () => { active = false; observer.disconnect(); map?.remove(); delete element.dataset.ready; };
  }, [latitude, longitude, href]);
  return <div ref={container} className={className} />;
}
