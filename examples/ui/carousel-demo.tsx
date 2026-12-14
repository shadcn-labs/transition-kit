import {
  Carousel,
  CarouselContent,
  CarouselDots,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/registry/ui/carousel";

const places = [
  {
    image: "/images/motion/coast-aerial.webp",
    place: "Cape Town",
    title: "Cliffside Road",
  },
  {
    image: "/images/motion/coast-huts.webp",
    place: "South coast",
    title: "Beach Huts",
  },
  {
    image: "/images/motion/coast-harbour.webp",
    place: "Old harbour",
    title: "Lighthouse Point",
  },
  {
    image: "/images/motion/coast-white.webp",
    place: "Bay terraces",
    title: "White Village",
  },
  {
    image: "/images/motion/coast-sunset.webp",
    place: "Fishing town",
    title: "Harbour Sunset",
  },
];

export const CarouselDemo = () => (
  <div className="@container w-full">
    <Carousel
      loop
      autoplay={5000}
      aria-label="Featured places"
      className="mx-auto w-full max-w-md"
    >
      <CarouselContent>
        {places.map((place, index) => (
          <CarouselItem
            key={place.title}
            className="bg-card text-card-foreground border-border/60 border"
          >
            <img
              src={place.image}
              alt=""
              draggable={false}
              className="bg-muted h-36 w-full object-cover select-none @md:h-48"
            />
            <div className="flex items-baseline justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="truncate font-medium">{place.title}</p>
                <p className="text-muted-foreground truncate text-sm">
                  {place.place}
                </p>
              </div>
              <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                {String(index + 1).padStart(2, "0")} /{" "}
                {String(places.length).padStart(2, "0")}
              </span>
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <div className="flex items-center justify-between">
        <CarouselPrevious />
        <CarouselDots />
        <CarouselNext />
      </div>
    </Carousel>
  </div>
);
