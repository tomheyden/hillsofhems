"use client";

import Image from "next/image";
import { useState } from "react";

type GalleryImage = {
  id?: string | null;
  url: string;
  altText?: string | null;
  width?: number | null;
  height?: number | null;
};

export function ProductGallery({
  images,
  title,
}: {
  images: GalleryImage[];
  title: string;
}) {
  const [active, setActive] = useState(0);
  const main = images[active] ?? images[0];

  if (!main) {
    return (
      <div className="aspect-[4/5] bg-muted rounded-md grid place-items-center text-sm text-muted-foreground">
        no image
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="aspect-[4/5] relative bg-muted rounded-md overflow-hidden">
        <Image
          src={main.url}
          alt={main.altText ?? title}
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
          priority
          className="object-cover"
        />
      </div>
      {images.length > 1 && (
        <ul className="grid grid-cols-5 gap-2" role="list">
          {images.map((img, i) => (
            <li key={img.id ?? img.url}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`View image ${i + 1}`}
                aria-current={i === active ? "true" : undefined}
                className={
                  "aspect-square relative w-full overflow-hidden rounded border transition " +
                  (i === active
                    ? "border-foreground"
                    : "border-transparent hover:border-muted-foreground")
                }
              >
                <Image
                  src={img.url}
                  alt=""
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
