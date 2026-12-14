import { HomeCtas } from "@/components/home-ctas";
import { HeroBadge } from "@/components/landing/hero-badge";
import { HeroShowcase } from "@/components/landing/hero-showcase";
import { Accent } from "@/components/landing/section-heading";

export const Hero = () => (
  <section className="rail">
    <div className="flex items-center justify-center px-4 pt-16 pb-14 md:pt-20">
      <div className="flex max-w-3xl flex-col items-center gap-6 text-center">
        <div className="rise">
          <HeroBadge />
        </div>

        <h1 className="rise text-3xl font-normal tracking-tight [--i:1] sm:text-5xl md:text-6xl">
          <Accent>Smooth</Accent> Transitions for Every <Accent>React</Accent>{" "}
          Change.
        </h1>

        <p className="rise text-muted-foreground max-w-2xl text-base leading-relaxed text-balance [--i:2] sm:text-lg">
          Animated components, theme and page transitions built on React&apos;s{" "}
          <code className="font-mono text-[0.9em]">&lt;ViewTransition&gt;</code>
          , plus gesture-driven Motion components. Install each one with a
          single shadcn command.
        </p>

        <HomeCtas className="rise mt-2 w-full max-w-xs flex-col gap-2 [--i:3] *:w-full sm:max-w-none sm:flex-row sm:gap-4 sm:*:w-auto" />
      </div>
    </div>
    <HeroShowcase />
  </section>
);
