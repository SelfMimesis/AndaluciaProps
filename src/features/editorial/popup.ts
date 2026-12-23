import { z } from "zod";
import { canonicalPopupPage, popupPages } from "./popup-pages";

export const popupSchema = z
  .object({
    title: z.string().trim().min(1).max(240),
    body: z.string().trim().max(20000),
    cover_path: z
      .string()
      .regex(/^(migration|uploads)\/[a-f0-9-]+\.webp$/)
      .nullable(),
    format: z.enum(["modal", "corner"]),
    photo_position: z.enum(["left", "right", "top", "bottom"]).default("left"),
    theme: z.enum(["paper", "white", "green"]),
    popup_page: z
      .string()
      .transform(canonicalPopupPage)
      .refine((value) => popupPages.some(([path]) => path === value)),
    link_label: z.string().trim().max(70),
    link_url: z
      .string()
      .trim()
      .max(2048)
      .refine((value) => {
        if (!value) return true;
        if (/[\\\s]/.test(value)) return false;
        if (value.startsWith("/")) return !value.startsWith("//");
        return URL.canParse(value) && new URL(value).protocol === "https:";
      }),
    newsletter: z.boolean(),
    status: z.enum(["draft", "published", "archived"]),
  })
  .refine((value) => !!value.link_url === !!value.link_label);
export type Popup = z.infer<typeof popupSchema>;
export type SavedPopup = Popup & { id: string; updated_at: string };
export const emptyPopup: Popup = {
  title: "",
  body: "",
  cover_path: null,
  format: "modal",
  photo_position: "left",
  theme: "paper",
  popup_page: "/",
  link_label: "",
  link_url: "",
  newsletter: false,
  status: "draft",
};
