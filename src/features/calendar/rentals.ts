import { z } from "zod";

export const groupsSchema = z.array(
  z.object({
    group_id: z.string(),
    project_name: z.string(),
    email: z.string().nullable(),
    entries: z.array(
      z.object({
        id: z.string(),
        email: z.string().nullable(),
        status: z.string(),
        request_id: z.string().nullable(),
        items: z.array(
          z.object({
            product_id: z.string(),
            name: z.string(),
            quantity: z.number(),
            pickup: z.string(),
            due: z.string(),
          }),
        ),
      }),
    ),
  }),
);
export type RentalGroups = z.infer<typeof groupsSchema>;
