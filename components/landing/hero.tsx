import { HomeCtas } from "@/components/home-ctas";
import { Accent } from "@/components/landing/section-heading";

export const Hero = () => (
  <section className="rail">
    <div className="flex items-center justify-center px-4 pt-12 pb-12 sm:pt-20 sm:pb-20 md:pt-28 md:pb-24">
      <div className="flex max-w-3xl flex-col items-center gap-4 text-center sm:gap-6">
        <h1 className="rise-text font-normal tracking-tight [--i:1] max-sm:text-[clamp(1.625rem,8.6vw,2.5rem)] max-sm:leading-[1.12] max-sm:text-balance sm:text-5xl md:text-6xl">
          <Accent>Smooth</Accent> Transitions for Every React Change.
        </h1>

        <p className="rise-text text-muted-foreground max-w-2xl text-[15px] leading-relaxed text-balance [--i:2] sm:text-lg">
          Animated React components built with Motion, plus theme and page
          transitions on React&apos;s View Transitions. Install any of them with
          one shadcn command.
        </p>

        <HomeCtas className="rise mt-2 w-full gap-2.5 [--i:3] max-sm:flex-nowrap max-sm:*:h-10 sm:gap-4" />
      </div>
    </div>
  </section>
);
