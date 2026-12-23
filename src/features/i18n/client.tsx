"use client";
import { useEffect, useSyncExternalStore } from "react";
import { isLanguage, type Language } from "./languages";
import { interfaceText } from "./interface";

const storageKey = "ap-language";
function preference(): Language {
  try {
    const code = localStorage.getItem(storageKey);
    return isLanguage(code) ? code : "es";
  } catch {
    return "es";
  }
}
function subscribe(notify: () => void) {
  window.addEventListener("ap-language", notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener("ap-language", notify);
    window.removeEventListener("storage", notify);
  };
}
export function useLanguage() {
  return useSyncExternalStore(subscribe, preference, () => "es" as const);
}
export function selectLanguage(lang: Language) {
  localStorage.setItem(storageKey, lang);
  window.dispatchEvent(new Event("ap-language"));
}

const attributes = ["aria-label", "alt", "title", "placeholder"];
const skip =
  "script,style,noscript,template,code,pre,textarea,input[type=password],[contenteditable=true],[translate=no],.wordmark,.header-brand,.footer-marquee,.fc-col-header-cell-cushion,.fc-daygrid-day-number,.fc-timegrid-slot-label-cushion,.fc-list-day-text,.fc-list-day-side-text";
type Slot = {
  node: Node;
  raw: string;
  shown: string;
  put: (text: string) => void;
  read: () => string | null;
};

// Use the original text node (not innerHTML), so React retains its event handlers and form state.
export function TranslationLayer({ glossary }: {
  glossary?: (text: string, language: Exclude<Language, "es">) => string | undefined;
} = {}) {
  const lang = useLanguage();
  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-Hans" : lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    if (lang === "es") return;
    const records = new Map<Node, Map<string, Slot>>();
    const cache = new Map<string, string>();
    const pending = new Map<string, Set<Slot>>();
    const controller = new AbortController();
    let active = true,
      busy = false,
      frame = 0,
      retry = 0;
    function display(slot: Slot, text: string) {
      if (slot.read() !== slot.raw) return;
      slot.shown = slot.raw.replace(slot.raw.trim(), () => text);
      if (slot.shown !== slot.raw) slot.put(slot.shown);
    }
    async function requestTexts(texts: string[]): Promise<string[]> {
      const response = await fetch("/api/traduccion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang, texts }),
        signal: controller.signal,
      });
      if (!response.ok) throw Error("Traducción pendiente");
      return (await response.json()).texts;
    }
    async function drain() {
      if (busy || !active || !pending.size) return;
      busy = true;
      try {
        while (active && pending.size) {
          const batch: string[] = [];
          let chars = 0;
          const visible: string[] = [],
            offscreen: string[] = [];
          for (const [key, slots] of pending) {
            const slot = [...slots].find(
              (s) => s.node.isConnected && s.read() === s.raw,
            );
            if (!slot) {
              pending.delete(key);
              continue;
            }
            const el =
              slot.node instanceof Element
                ? slot.node
                : slot.node.parentElement;
            const box = el?.getBoundingClientRect();
            (box && box.height && box.bottom > 0 && box.top < innerHeight
              ? visible
              : offscreen
            ).push(key);
          }
          for (const key of [...visible, ...offscreen]) {
            if (
              batch.length &&
              (key.length > 8000 ||
                batch[0].length > 8000 ||
                chars + key.length > 10000 ||
                batch.length >= 20)
            )
              break;
            batch.push(key);
            chars += key.length;
          }
          if (!batch.length) break;
          let texts: string[];
          if (batch[0].length > 8000) {
            const translated: string[] = [];
            for (const part of batch[0].match(
              /.{1,6000}(?:\s|$)|.{1,6000}/gu,
            ) ?? [])
              translated.push(...(await requestTexts([part])));
            texts = [translated.join(" ")];
          } else {
            texts = await requestTexts(batch);
          }
          if (!active) return;
          batch.forEach((key, i) => {
            const translated = texts[i] || key;
            cache.set(key, translated);
            for (const slot of pending.get(key) || [])
              display(slot, translated);
            pending.delete(key);
          });
        }
      } catch {
        if (active)
          retry = window.setTimeout(() => {
            retry = 0;
            void drain();
          }, 4000);
      } finally {
        busy = false;
      }
    }
    function register(
      node: Node,
      key: string,
      raw: string,
      put: Slot["put"],
      read: Slot["read"],
    ) {
      const source = raw.trim().replace(/\s+/g, " ");
      if (
        !/[a-záéíóúñü]/i.test(source) ||
        /^(?:https?:|www\.|[^\s]+@[^\s]+$|(?:ref\.?\s*)?[A-ZÑ0-9-]+-\d+$)/i.test(
          source,
        ) ||
        /^(?:Andalucía Props\.?|Instagram|WhatsApp|PDF|SKU)$/i.test(source)
      )
        return;
      let slots = records.get(node);
      if (!slots) {
        slots = new Map();
        records.set(node, slots);
      }
      const old = slots.get(key);
      if (
        old &&
        (raw === old.shown || (raw === old.raw && old.shown === old.raw))
      )
        return;
      const slot = { node, raw, shown: raw, put, read };
      slots.set(key, slot);
      const known =
        glossary?.(source, lang as Exclude<Language, "es">) ??
        interfaceText(source, lang as Exclude<Language, "es">) ??
        cache.get(source);
      if (known !== undefined) {
        display(slot, known);
        return;
      }
      let tasks = pending.get(source);
      if (!tasks) {
        tasks = new Set();
        pending.set(source, tasks);
      }
      tasks.add(slot);
    }
    function scan(node: Node) {
      if (node instanceof Text) {
        const el = node.parentElement;
        if (!el || el.closest(skip)) return;
        const raw = node.data;
        register(
          node,
          "text",
          raw,
          (t) => {
            if (el instanceof HTMLOptionElement && !el.hasAttribute("value"))
              el.value = el.value;
            node.data = t;
          },
          () => node.data,
        );
      } else if (node instanceof Element) {
        if (node.matches(skip) || node.closest("[translate=no]")) return;
        for (const key of attributes) {
          const raw = node.getAttribute(key);
          if (raw)
            register(
              node,
              key,
              raw,
              (t) => node.setAttribute(key, t),
              () => node.getAttribute(key),
            );
        }
        node.childNodes.forEach(scan);
      }
    }
    const changed = new Set<Node>();
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "childList") m.addedNodes.forEach((n) => changed.add(n));
        else changed.add(m.target);
      }
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        changed.forEach((n) => {
          if (n.isConnected) scan(n);
        });
        changed.clear();
        for (const n of records.keys()) if (!n.isConnected) records.delete(n);
        if (!retry) void drain();
      });
    });
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: attributes,
    });
    scan(document.body);
    if (document.querySelector("title")) scan(document.querySelector("title")!);
    void drain();
    return () => {
      active = false;
      controller.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(retry);
      records.forEach((slots, n) => {
        if (n.isConnected)
          slots.forEach((slot) => {
            if (slot.read() === slot.shown && slot.raw !== slot.shown)
              slot.put(slot.raw);
          });
      });
    };
  }, [lang, glossary]);
  return null;
}
