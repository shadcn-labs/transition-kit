import { Link } from "@tanstack/react-router";
import { HeartIcon, PlusIcon } from "lucide-react";

import { SectionHeading } from "@/components/landing/section-heading";
import { ROUTES } from "@/constants/routes";
import { tiers } from "@/lib/sponsors";
import { Button3D } from "@/registry/motion/button-3d";

const SLOT =
  "group focus-visible:ring-ring/50 flex h-14 items-center justify-center rounded-xl px-4 transition-colors outline-none focus-visible:ring-[3px] sm:h-20";

const Tier = ({ tier }: { tier: (typeof tiers)[number] }) => {
  const open = Math.max(0, tier.slots - tier.sponsors.length);

  return (
    <div className="flex flex-col gap-3 px-4 py-5 sm:gap-4 md:px-8 md:py-8">
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="size-5 shrink-0 rounded-full shadow-[inset_0_1px_1px_rgb(255_255_255/0.45),inset_0_-1px_2px_rgb(0_0_0/0.2),0_1px_2px_rgb(0_0_0/0.15)]"
          style={{ background: tier.colors.bg }}
        />
        <h3 className="text-sm font-medium">{tier.name}</h3>
        <span className="text-muted-foreground ml-auto text-xs tabular-nums">
          {open === 0 ? "Full" : `${open} open`}
        </span>
      </div>
      {tier.sponsors.map((sponsor) => (
        <a
          key={sponsor.name}
          href={sponsor.href}
          target="_blank"
          rel="noopener noreferrer sponsored"
          className={`${SLOT} bg-muted/50 hover:bg-muted`}
        >
          {sponsor.logo ? (
            <img
              src={sponsor.logo}
              alt={sponsor.name}
              loading="lazy"
              className="h-7 w-auto max-w-full object-contain opacity-75 transition-opacity group-hover:opacity-100"
            />
          ) : (
            <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
              {sponsor.Mark ? <sponsor.Mark /> : null}
              <span className="truncate">{sponsor.name}</span>
            </span>
          )}
        </a>
      ))}
      {open > 0 ? (
        <Link
          to={ROUTES.SPONSOR}
          viewTransition={{ types: ["nav-forward"] }}
          aria-label={`Your logo here: see the ${tier.name} tier`}
          className={`${SLOT} text-muted-foreground hover:border-brand/40 hover:bg-brand/5 hover:text-brand-text gap-1.5 border border-dashed text-sm`}
        >
          <PlusIcon
            aria-hidden="true"
            className="size-4 transition-transform duration-300 group-hover:rotate-90 motion-reduce:transition-none"
          />
          Your logo here
        </Link>
      ) : null}
    </div>
  );
};

export const Sponsors = () => (
  <section className="rail">
    <SectionHeading
      title="Help keep it free."
      description="Every component here is free and open source. Sponsoring pays for the time it takes to build the next ones."
    />
    <div className="grid divide-y sm:grid-cols-3 sm:divide-x sm:divide-y-0">
      {tiers.map((tier) => (
        <Tier key={tier.name} tier={tier} />
      ))}
    </div>
    <div className="flex flex-col items-start justify-between gap-4 border-t px-4 py-5 sm:flex-row sm:items-center md:px-8">
      <p className="text-muted-foreground text-sm">
        Sponsors get their logo here and on the sponsor page.
      </p>
      <Button3D asChild>
        <Link to={ROUTES.SPONSOR} viewTransition={{ types: ["nav-forward"] }}>
          <HeartIcon aria-hidden="true" />
          Become a sponsor
        </Link>
      </Button3D>
    </div>
  </section>
);
