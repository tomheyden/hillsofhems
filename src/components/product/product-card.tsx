import Image from "next/image";

import { Link } from "@/lib/i18n/navigation";
import { formatPriceRange } from "@/lib/utils/format";

type ProductCardProps = {
  product: {
    handle: string;
    title: string;
    vendor?: string | null;
    featuredImage?: {
      url: string;
      altText?: string | null;
      width?: number | null;
      height?: number | null;
    } | null;
    priceRange: {
      minVariantPrice: { amount: string | number; currencyCode: string };
      maxVariantPrice?: { amount: string | number; currencyCode: string };
    };
  };
  locale: string;
  priority?: boolean;
};

export function ProductCard({ product, locale, priority }: ProductCardProps) {
  return (
    <Link
      href={`/products/${product.handle}`}
      className="group block"
      prefetch={false}
    >
      <div className="aspect-[4/5] relative bg-muted overflow-hidden rounded-md">
        {product.featuredImage?.url ? (
          <Image
            src={product.featuredImage.url}
            alt={product.featuredImage.altText ?? product.title}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            priority={priority}
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-xs text-muted-foreground">
            no image
          </div>
        )}
      </div>
      <div className="mt-3 space-y-0.5">
        <h3 className="text-sm font-medium leading-tight">{product.title}</h3>
        {product.vendor && (
          <p className="text-xs text-muted-foreground">{product.vendor}</p>
        )}
        <p className="text-sm tabular-nums">
          {formatPriceRange(product.priceRange, locale)}
        </p>
      </div>
    </Link>
  );
}
