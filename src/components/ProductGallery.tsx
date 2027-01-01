"use client";

import { useState } from "react";

import type { ProductDetail } from "@/lib/types";

import { PartImage } from "./PartImage";

export function ProductGallery({
  product,
}: {
  product: Pick<ProductDetail, "name" | "sku" | "category" | "images">;
}) {
  const { name, sku, category, images } = product;
  const [selected, setSelected] = useState(0);

  return (
    <div>
      <div className="gallery__main">
        <PartImage
          src={images[selected] ?? null}
          name={name}
          sku={sku}
          category={category}
          className="gallery__svg"
        />
      </div>
      {images.length > 1 && (
        <div className="gallery__thumbs">
          {images.map((url, index) => (
            <button
              key={url}
              type="button"
              className="gallery__thumb"
              aria-label={`Show photo ${index + 1} of ${images.length}`}
              aria-pressed={index === selected}
              onClick={() => setSelected(index)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="gallery__svg part-photo" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
