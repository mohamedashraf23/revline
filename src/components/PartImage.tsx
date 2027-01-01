import { PartArt } from "./PartArt";

/** A product's photo, or its drawn stand-in while it has none. */
export function PartImage({
  src,
  name,
  sku,
  category,
  className,
}: {
  src: string | null;
  name: string;
  sku: string;
  category: string;
  className: string;
}) {
  if (!src) return <PartArt sku={sku} category={category} className={className} />;
  // Sellers may link images from any https host, which next/image would reject.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={name} loading="lazy" className={`${className} part-photo`} />;
}
