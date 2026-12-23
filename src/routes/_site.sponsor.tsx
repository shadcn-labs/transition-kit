import { createFileRoute, useLoaderData } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { Heart, Plus, Star } from "lucide-react";

import { ExternalLinkButton } from "@/components/external-link-button";
import { PageTransition } from "@/components/page-transition";
import { LINK, MAINTAINERS } from "@/constants/links";
import { ROUTES } from "@/constants/routes";
import { getStargazers } from "@/lib/github";
import { tiers } from "@/lib/sponsors";
import { Button3D } from "@/registry/motion/button-3d";
import { createPageMetadata } from "@/seo/metadata";

const metadata = createPageMetadata({
  description:
    "Support transition-kit, open-source animated components and theme and page transitions for React. Sponsor tiers, stargazers, and how to contribute.",
  path: ROUTES.SPONSOR,
  title: "Sponsor",
});

const loadStargazers = createServerFn({ method: "GET" }).handler(() =>
  getStargazers()
);

const MAINTAINER =
  MAINTAINERS.find((maintainer) => maintainer.login === "AbdullahMukadam") ??
  MAINTAINERS[0];

const SponsorPage = () => {
  const stargazers = useLoaderData({ from: "/_site/sponsor" });

  return (
    <PageTransition>
      <div className="rail-wide flex-1">
        <section className="relative">
          <div className="container flex max-w-2xl flex-col items-center gap-5 pt-16 pb-12 text-center md:pt-20 lg:pt-24">
            <span className="border-brand/25 bg-brand/10 text-brand-text inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-xs font-medium">
              <Heart className="size-3.5" />
              Sponsor
            </span>
            <h1 className="text-4xl font-normal tracking-tight text-balance sm:text-5xl">
              Keep transition-kit free
            </h1>
            <p className="text-muted-foreground max-w-lg text-base text-balance">
              Every component here is free and open source, and that&apos;s not
              changing. Sponsoring pays for the time it takes to build the next
              ones.
            </p>
            <p className="text-muted-foreground max-w-lg text-sm text-balance">
              Any amount helps. Not a money thing? A star or a share means a lot
              too.
            </p>
          </div>
        </section>

        <section className="relative">
          <div className="container max-w-md pb-16">
            <div
              id="maintainers"
              className="bezel scroll-mt-24 flex flex-col items-center gap-4 p-6 text-center"
            >
              <img
                src={MAINTAINER.avatar}
                alt=""
                width={64}
                height={64}
                className="ring-background size-16 rounded-full shadow-[0_0_0_1px_var(--border),0_8px_24px_-8px_var(--brand-glow)] ring-4"
              />
              <div className="flex flex-col gap-0.5">
                <p className="text-base font-medium">{MAINTAINER.name}</p>
                <p className="text-muted-foreground font-mono text-xs">
                  @{MAINTAINER.login}
                </p>
              </div>
              <p className="text-muted-foreground max-w-xs text-sm text-balance">
                Designs and builds every transition and component in the kit.
              </p>
              <Button3D asChild className="w-full">
                <a
                  href={MAINTAINER.sponsor}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Sponsor ${MAINTAINER.name} on GitHub`}
                >
                  <Heart />
                  Sponsor on GitHub
                </a>
              </Button3D>
            </div>
          </div>
        </section>

        <section className="relative">
          <div className="container flex max-w-2xl flex-col gap-3 pb-6">
            <h2 className="text-muted-foreground px-1 text-xs font-medium tracking-wide uppercase">
              Sponsors
            </h2>
            {tiers.map((tier) => {
              const empty = Math.max(0, tier.slots - tier.sponsors.length);
              return (
                <div
                  key={tier.name}
                  className="bezel flex flex-col gap-3 p-3 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3 px-1 sm:w-36 sm:shrink-0">
                    <span
                      aria-hidden="true"
                      className="size-7 shrink-0 rounded-full shadow-[inset_0_1px_1px_rgb(255_255_255/0.45),inset_0_-1px_2px_rgb(0_0_0/0.2),0_1px_2px_rgb(0_0_0/0.15)]"
                      style={{ background: tier.colors.bg }}
                    />
                    <div className="flex flex-col">
                      <h3 className="text-sm font-medium">{tier.name}</h3>
                      <span className="text-muted-foreground text-xs whitespace-nowrap tabular-nums">
                        {empty === 1 ? "1 spot open" : `${empty} spots open`}
                      </span>
                    </div>
                  </div>
                  <div className="grid flex-1 grid-cols-3 gap-2">
                    {tier.sponsors.map((sponsor) => (
                      <a
                        key={sponsor.name}
                        href={sponsor.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bezel-inner group flex h-14 items-center justify-center px-3 transition-colors"
                      >
                        {sponsor.logo ? (
                          <img
                            src={sponsor.logo}
                            alt={sponsor.name}
                            className="h-6 w-auto opacity-70 transition-opacity group-hover:opacity-100"
                          />
                        ) : (
                          <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
                            {sponsor.Mark ? (
                              <sponsor.Mark className="size-5" />
                            ) : null}
                            <span className="truncate">{sponsor.name}</span>
                          </span>
                        )}
                      </a>
                    ))}
                    {Array.from({ length: empty }, (_, index) => (
                      <a
                        key={`${tier.name}-${index}`}
                        href={MAINTAINER.sponsor}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Sponsor at the ${tier.name} tier`}
                        className="group text-muted-foreground/70 hover:border-brand/40 hover:bg-brand/5 hover:text-brand-text focus-visible:ring-ring/50 flex h-14 items-center justify-center gap-1.5 rounded-lg border border-dashed text-xs font-medium transition-colors outline-none focus-visible:ring-[3px]"
                      >
                        <Plus className="size-3.5 transition-transform duration-300 group-hover:rotate-90" />
                        Your logo
                      </a>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {stargazers.length > 0 && (
          <section className="relative">
            <div className="container max-w-2xl pt-6">
              <div className="bezel flex flex-col gap-4 p-4">
                <div className="flex items-center gap-2 px-1">
                  <Star className="text-muted-foreground size-3.5" />
                  <h2 className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                    Stargazers
                  </h2>
                  <span className="text-muted-foreground/70 text-xs tabular-nums">
                    {stargazers.length}
                  </span>
                </div>
                <div className="flex flex-wrap justify-center gap-1">
                  {stargazers.map((user) => (
                    <a
                      key={user.login}
                      href={`https://github.com/${user.login}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={user.login}
                      className="group rounded-full p-0.5"
                    >
                      <img
                        src={user.avatar_url}
                        alt={user.login}
                        width={36}
                        height={36}
                        className="ring-border group-hover:ring-brand/50 size-9 rounded-full ring-1 transition-[scale,box-shadow] duration-200 group-hover:scale-110"
                      />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="relative">
          <div className="container flex flex-col items-center gap-4 py-16 md:py-20 lg:py-24">
            <div className="flex flex-col items-center gap-2 text-center">
              <h2 className="text-2xl font-normal tracking-tight">
                Want to back the project?
              </h2>
              <p className="text-muted-foreground max-w-sm text-sm text-balance">
                A sponsorship, a star or a share: every bit helps.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button3D asChild>
                <a
                  href={MAINTAINER.sponsor}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Heart />
                  Become a sponsor
                </a>
              </Button3D>
              <ExternalLinkButton
                sound="star"
                variant="outline"
                href={LINK.GITHUB}
              >
                <Star />
                Star on GitHub
              </ExternalLinkButton>
            </div>
          </div>
        </section>
      </div>
    </PageTransition>
  );
};
export const Route = createFileRoute("/_site/sponsor")({
  component: SponsorPage,
  head: () => metadata,
  loader: () => loadStargazers(),
});
