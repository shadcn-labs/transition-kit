import { HomeCtas } from "@/components/home-ctas";
import { Accent } from "@/components/landing/section-heading";

export const Hero = () => (
  <section className="rail">
    <div className="flex items-center justify-center px-4 pt-20 pb-20 md:pt-28 md:pb-24">
      <div className="flex max-w-3xl flex-col items-center gap-6 text-center">
        <h1 className="rise text-3xl font-normal tracking-tight [--i:1] sm:text-5xl md:text-6xl">
          <Accent>Smooth</Accent> Transitions for Every React Change.
        </h1>

        <p className="rise text-muted-foreground max-w-2xl text-base leading-relaxed text-balance [--i:2] sm:text-lg">
          Animated React components built with Motion, plus theme and page
          transitions on View Transitions. Install any of them with one shadcn
          command.
        </p>

        <HomeCtas className="rise mt-2 w-full max-w-xs flex-col gap-2 [--i:3] *:w-full sm:max-w-none sm:flex-row sm:gap-4 sm:*:w-auto" />
      </div>
    </div>
  </section>
);
