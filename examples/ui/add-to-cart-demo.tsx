import * as React from "react";

import {
  AddToCartButton,
  CartButton,
  CartProvider,
  useCart,
} from "@/registry/ui/add-to-cart";

const products = [
  {
    id: "slow-water",
    image: "/images/motion/cover-tide.webp",
    name: "Slow Water print",
    price: 24,
  },
  {
    id: "afterglow",
    image: "/images/motion/cover-orb.webp",
    name: "Afterglow print",
    price: 32,
  },
  {
    id: "violet-hour",
    image: "/images/motion/cover-bloom.webp",
    name: "Violet Hour print",
    price: 28,
  },
];

type Product = (typeof products)[number];

const ProductArt = ({ product }: { product: Product }) => (
  <img
    src={product.image}
    alt=""
    draggable={false}
    className="bg-muted size-full object-cover select-none"
  />
);

const ProductCard = ({ product }: { product: Product }) => {
  const imageRef = React.useRef<HTMLDivElement>(null);
  // A row on narrow screens, a card once three fit side by side.
  return (
    <div className="bg-card text-card-foreground border-border/60 flex items-center gap-3 rounded-xl border p-2 @lg:flex-col @lg:items-stretch @lg:p-3">
      <div
        ref={imageRef}
        className="size-14 shrink-0 overflow-hidden rounded-lg @lg:aspect-[4/3] @lg:size-auto"
      >
        <ProductArt product={product} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 px-0.5 @lg:flex-row @lg:items-baseline @lg:justify-between">
        <p className="truncate text-sm font-medium">{product.name}</p>
        <p className="text-muted-foreground text-sm tabular-nums">
          ${product.price}
        </p>
      </div>
      <AddToCartButton
        productId={product.id}
        image={<ProductArt product={product} />}
        source={imageRef}
        className="h-8 shrink-0 px-3 text-xs @lg:w-full @lg:text-sm"
      >
        <span className="@lg:hidden">Add</span>
        <span className="hidden @lg:inline">Add to cart</span>
      </AddToCartButton>
    </div>
  );
};

const Header = () => {
  const { items } = useCart();
  const total = items.reduce(
    (sum, item) =>
      sum +
      item.quantity * (products.find((p) => p.id === item.id)?.price ?? 0),
    0
  );
  return (
    <header className="flex items-center justify-between gap-3">
      <div>
        <p className="font-semibold tracking-tight">Studio Goods</p>
        <p className="text-muted-foreground text-xs tabular-nums">
          Subtotal ${total}
        </p>
      </div>
      <CartButton />
    </header>
  );
};

export const AddToCartDemo = () => (
  <CartProvider>
    <div className="@container w-full max-w-xl">
      <div className="flex flex-col gap-4">
        <Header />
        <div className="grid grid-cols-1 gap-2 @lg:grid-cols-3 @lg:gap-3">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </div>
  </CartProvider>
);
