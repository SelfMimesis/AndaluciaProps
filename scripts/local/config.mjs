import path from "node:path";
// Browser tests use a separate database cluster, inbox, runtime secrets and photo directory.
export const testing = process.env.AP_STACK_TEST === "1";
export const root = path.resolve(testing ? ".tools/rental-qa" : ".local");
export const envPath = testing ? path.join(root, "app.env") : ".env.local";
export const host = "127.0.0.1";
const start = testing ? 55579 : 55479;
export const ports = {
  db: start,
  gateway: start + 1,
  auth: start + 3,
  rest: start + 4,
  smtp: start + 5,
  inbox: start + 6,
};
export const base = "http://" + host + ":" + ports.gateway;
export const inbox = "http://" + host + ":" + ports.inbox;
export const media = path.join(root, "media");
