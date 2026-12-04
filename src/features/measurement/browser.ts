import {
  consentKey,
  pageGroup,
  parseChoice,
  safeEvent,
  type Signal,
} from "./policy";
import type { Measurement } from "./config";

let settings: Measurement | null = null;
let frame: HTMLIFrameElement | null = null;
let ready = false;
let revoking = false;
let timer = 0;
let pending: object[] = [];
let lastView = "";
type Clarity = ((...values: unknown[]) => void) & { q?: unknown[][] };
declare global {
  interface Window {
    clarity?: Clarity;
  }
}

export function choice() {
  try {
    return parseChoice(localStorage.getItem(consentKey));
  } catch {
    return null;
  }
}
function dispose() {
  frame?.remove();
  frame = null;
  ready = false;
  pending = [];
  clearTimeout(timer);
}
function send(message: object) {
  if (settings?.frame)
    frame?.contentWindow?.postMessage(message, settings.frame);
}
function receive(e: MessageEvent) {
  if (
    !settings ||
    e.origin !== settings.frame ||
    !frame ||
    e.source !== frame.contentWindow
  )
    return;
  if (e.data?.type === "revoked" && revoking) {
    try {
      localStorage.removeItem("ap-ga-cleanup");
    } catch {}
    dispose();
    return;
  }
  if (e.data?.type !== "ready") return;
  ready = true;
  if (revoking || !choice()?.ga) {
    send({ type: "revoke" });
    return;
  }
  send({ type: "grant", page: pageGroup(location.pathname) || "/seleccion" });
  pending.forEach(send);
  pending = [];
}
function createFrame() {
  if (frame || !settings?.ga) return;
  frame = document.createElement("iframe");
  frame.hidden = true;
  frame.title = "Analytics";
  frame.referrerPolicy = "no-referrer";
  frame.sandbox.add("allow-scripts", "allow-same-origin");
  frame.src = settings.frame + "/medicion/ga";
  document.body.append(frame);
}
export function configure(config: Measurement) {
  settings = location.origin === config.origin ? config : null;
  window.addEventListener("message", receive);
}
function referral() {
  try {
    const host = new URL(document.referrer).hostname;
    for (const source of [
      "google.com",
      "google.es",
      "bing.com",
      "instagram.com",
    ]) {
      if (host === source || host.endsWith("." + source))
        return "https://www." + source + "/";
    }
  } catch {}
  return "";
}

export function track(signal: Signal) {
  if (!settings?.ga || revoking || !choice()?.ga) return;
  const page = pageGroup(location.pathname);
  const event = safeEvent(signal, page);
  if (!event) return;
  createFrame();
  const message = { type: "event", ...event, page, referrer: referral() };
  if (ready) send(message);
  else if (pending.length < 60) pending.push(message);
}
export function visit(path: string) {
  if (!pageGroup(path)) {
    // Let a confirmed request leave the isolated frame before leaving checkout.
    if (!revoking && frame) {
      clearTimeout(timer);
      timer = window.setTimeout(dispose, 2500);
    }
    lastView = "";
    return;
  }
  if (!revoking) clearTimeout(timer);
  if (!choice()?.ga || !settings?.ga || lastView === path) return;
  lastView = path;
  track({ name: "page_view" });
  window.dispatchEvent(new Event("ap-measured-page"));
}
export function withdrawGoogle() {
  if (!settings?.ga) return;
  try {
    localStorage.setItem("ap-ga-cleanup", "1");
  } catch {}
  pending = [];
  revoking = true;
  lastView = "";
  createFrame(); // Also clear frame-host cookies if consent was withdrawn on an unmeasured page.
  if (ready) send({ type: "revoke" });
  clearTimeout(timer);
  timer = window.setTimeout(dispose, 3000);
}
export function grantGoogle() {
  if (revoking) dispose();
  try {
    localStorage.removeItem("ap-ga-cleanup");
  } catch {}
  revoking = false;
  visit(location.pathname);
}

export function recordEditorial() {
  if (
    !settings?.clarity ||
    window.clarity ||
    !choice()?.clarity ||
    !document.querySelector("[data-recordable]") ||
    !["/nosotros", "/portfolio"].includes(location.pathname) ||
    location.search ||
    location.hash ||
    document.referrer ||
    document.querySelector(
      '[src^="/media/"], input[type=email], input[type=password], textarea, [autocomplete^="cc-"]',
    )
  )
    return;
  const queue: Clarity = (...args) => {
    (queue.q ||= []).push(args);
  };
  window.clarity = queue;
  queue("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" });
  const script = document.createElement("script");
  script.async = true;
  script.referrerPolicy = "no-referrer";
  script.src = "https://www.clarity.ms/tag/" + settings.clarity;
  document.head.append(script);
}
export function withdrawClarity() {
  window.clarity?.("consentv2", {
    ad_Storage: "denied",
    analytics_Storage: "denied",
  });
  for (const name of ["_clck", "_clsk"]) {
    const suffix = "; Max-Age=0; Path=/; Secure; SameSite=Lax";
    document.cookie = name + "=" + suffix;
    const parts = location.hostname.split(".");
    while (parts.length > 1) {
      document.cookie = name + "=; Domain=" + parts.join(".") + suffix;
      parts.shift();
    }
  }
  // Destroy the recording context, including its observers. Never navigate away from an unfinished form.
  if (window.clarity) location.reload();
}
