import { ProductCard } from "@/components/product/product-card";

type Product = Parameters<typeof ProductCard>[0]["product"];

export function CollectionGrid({
  products,
  locale,
}: {
  products: Product[];
  locale: string;
}) {
  return (
    <ul
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-10"
      role="list"
    >
      {products.map((product, i) => (
        <li key={product.handle}>
          <ProductCard product={product} locale={locale} priority={i < 4} />
        </li>
      ))}
    </ul>
  );
}
