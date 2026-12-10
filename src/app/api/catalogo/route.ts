import { queryFrom, type Params } from "@/features/catalog/model";
import { search, pageSize } from "@/features/catalog/repository";

export async function GET(request: Request) {
  const params: Params = Object.create(null);
  for (const [k, v] of new URL(request.url).searchParams) {
    const previous = params[k];
    params[k] = previous === undefined ? v : [previous, v].flat();
  }
  const query = queryFrom(params);
  const { products, total } = await search(query);
  return Response.json({
    products: products.map(({ id, slug, name, images, categories }) => ({
      id,
      slug,
      name,
      images: images.slice(0, 1),
      categories,
    })),
    more: products.length === pageSize && query.page * pageSize < total,
  });
}
