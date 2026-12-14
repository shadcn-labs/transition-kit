import { StarIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  ProductGallery,
  ProductGalleryMain,
  ProductGalleryThumbnails,
} from "@/registry/ui/product-gallery";
import type { ProductGalleryImage } from "@/registry/ui/product-gallery";

const images: ProductGalleryImage[] = [
  {
    alt: "Cover: a cliff road above the ocean",
    id: "cover",
    src: "/images/motion/coast-aerial.webp",
  },
  {
    alt: "Spread: a row of beach huts",
    id: "huts",
    src: "/images/motion/coast-huts.webp",
  },
  {
    alt: "Spread: a lighthouse on the harbour",
    id: "harbour",
    src: "/images/motion/coast-harbour.webp",
  },
  {
    alt: "Spread: white houses on a bay",
    id: "white",
    src: "/images/motion/coast-white.webp",
  },
  {
    alt: "Spread: a fishing town at sunset",
    id: "sunset",
    src: "/images/motion/coast-sunset.webp",
  },
];

export const ProductGalleryDemo = () => (
  <div className="@container w-full max-w-xl">
    <div className="flex flex-col gap-6 @md:flex-row @md:items-center">
      <ProductGallery
        images={images}
        aria-label="Coastline photo book pages"
        className="w-full max-w-64 shrink-0 self-center"
      >
        <ProductGalleryMain />
        <ProductGalleryThumbnails className="*:size-11" />
      </ProductGallery>
      <div className="flex min-w-0 flex-col gap-3">
        <div>
          <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
            Northline Press
          </p>
          <h3 className="text-xl font-semibold tracking-tight">
            Coastline Photo Book
          </h3>
          <div className="text-muted-foreground mt-1 flex items-center gap-1 text-xs">
            <StarIcon className="size-3.5 fill-current" />
            4.8 · 1,204 reviews
          </div>
        </div>
        <p className="text-2xl font-semibold">
          $38
          <span className="text-muted-foreground text-sm font-normal">
            {" "}
            · Hardcover
          </span>
        </p>
        <p className="text-muted-foreground text-sm">
          96 pages of coastal photography from five countries, printed on matte
          paper. 24 × 30 cm.
        </p>
        <Button className="w-fit">Add to cart</Button>
      </div>
    </div>
  </div>
);
