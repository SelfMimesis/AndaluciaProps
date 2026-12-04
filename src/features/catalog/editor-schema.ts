import { z } from "zod";
import { groupClassifications } from "./classification";
export const productInput = z.object({
  id: z.uuid().nullable(),
  updated_at: z.string().nullable(),
  name: z.string().trim().min(1).max(240),
  slug: z
    .string()
    .max(230)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  sku: z.string().trim().max(120),
  description: z.string().max(12000),
  status: z.enum(["draft", "published", "archived"]),
  quantity: z.number().int().min(0).max(1000000).nullable(),
  verified: z.boolean().default(false),
  location: z.string().max(300),
  notes: z.string().max(3000),
  tags: z.array(z.string().min(1).max(100)).max(100),
  categories: z.array(z.uuid()).max(100),
  attributes: z.record(
    z.string().min(1).max(80),
    z.array(z.string().min(1).max(180)).max(40),
  ).transform(groupClassifications).refine(attributes =>
    Object.values(attributes).every(values => values.length <= 40),
  ),
  images: z
    .array(
      z.object({
        path: z
          .string()
          .max(300)
          .regex(/^(?:migration|uploads)\/[a-f0-9-]+\.webp$/),
        alt: z.string().max(350),
      }),
    )
    .max(64),
});
export type ProductInput = z.infer<typeof productInput>;
export const blankProduct: ProductInput = {
  id: null,
  updated_at: null,
  name: "",
  slug: "",
  sku: "",
  description: "",
  status: "draft",
  quantity: null,
  verified: false,
  location: "",
  notes: "",
  tags: [],
  categories: [],
  attributes: {},
  images: [],
};
export const editorialSlug = (name: string) =>
  name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
