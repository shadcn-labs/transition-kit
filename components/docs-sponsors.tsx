"use client";

import { Link } from "@tanstack/react-router";
import { ArrowRightIcon, PlusIcon } from "lucide-react";
import { useSyncExternalStore } from "react";

import { EditorcnMark } from "@/components/editorcn-mark";
import { LINK } from "@/constants/links";
import { ROUTES } from "@/constants/routes";
import { tiers } from "@/lib/sponsors";
import { addQueryParams } from "@/lib/url";
import { Button3D } from "@/registry/motion/button-3d";

const PRO_HREF = addQueryParams(LINK.EDITORCN_PRO, {
  utm_campaign: "docs-sidebar",
  utm_medium: "referral",
  utm_source: "transition-kit",
});

/** Keep in sync with the sale on editorcn Pro. The offer hides itself after `endsAt`. */
const SALE = {
  code: "EDITORCNPRO25",
  endsAt: Date.parse("2026-12-31T23:59:59+05:30"),
  endsLabel: "Dec 31",
  title: "Christmas sale: 25% off",
};

const subscribe = (onChange: () => void) => {
  const id = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(id);
};
const isSaleLive = () => Date.now() < SALE.endsAt;

const sponsoredTiers = tiers.filter((tier) => tier.sponsors.length > 0);

const EditorcnPro = () => {
  const saleLive = useSyncExternalStore(subscribe, isSaleLive, isSaleLive);

  return (
    <section className="flex flex-col gap-4 p-5">
      <div className="flex items-center gap-2">
        <EditorcnMark />
        <h2 className="text-sm font-medium">editorcn</h2>
        <span className="border-border/70 bg-muted/40 text-muted-foreground inline-flex h-5 items-center rounded-[5px] border px-1.5 text-[11px] leading-none">
          Pro
        </span>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">
          {saleLive ? SALE.title : "Complete editor apps for React"}
        </p>
        <p className="text-muted-foreground text-[0.8rem] leading-relaxed">
          Chat, docs, notes, blog and mail templates for React. Pay once, use
          them for life.
        </p>
        {saleLive ? (
          <p className="text-muted-foreground text-[0.8rem] leading-relaxed">
            Code{" "}
            <span className="text-foreground font-mono text-xs">
              {SALE.code}
            </span>
            , until {SALE.endsLabel}
          </p>
        ) : null}
      </div>
      <Button3D asChild className="w-full">
        <a href={PRO_HREF} target="_blank" rel="noopener">
          Explore editorcn Pro
        </a>
      </Button3D>
    </section>
  );
};

export const DocsSponsors = () => (
  <aside
    aria-label="Sponsors"
    className="flex min-h-[calc(100svh-var(--header-height))] flex-col"
  >
    <EditorcnPro />
    <div className="mt-auto border-t">
      {sponsoredTiers.map((tier) => (
        <section key={tier.name} className="flex flex-col gap-2 px-5 pt-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium">Sponsors</h2>
            <span className="text-muted-foreground text-xs">{tier.name}</span>
          </div>
          <ul className="-mx-2 flex flex-col">
            {tier.sponsors.map(({ Mark, description, href, logo, name }) => (
              <li key={name}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener sponsored"
                  className="hover:bg-muted/50 focus-visible:ring-ring/50 flex items-start gap-3 rounded-lg p-2 transition-colors outline-none focus-visible:ring-[3px]"
                >
                  {Mark ? <Mark className="size-8" /> : null}
                  {!Mark && logo ? (
                    <img
                      src={logo}
                      alt=""
                      className="size-8 shrink-0 object-contain"
                    />
                  ) : null}
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-sm leading-tight font-medium">
                      {name}
                    </span>
                    <span className="text-muted-foreground text-[0.8rem] leading-snug">
                      {description}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-2">
            {Array.from(
              { length: Math.max(0, tier.slots - tier.sponsors.length) },
              (_, index) => (
                <Link
                  key={`${tier.name}-${index}`}
                  to={ROUTES.SPONSOR}
                  viewTransition={{ types: ["nav-forward"] }}
                  aria-label={`Your logo here: see the ${tier.name} tier`}
                  className="group text-muted-foreground hover:border-brand/40 hover:bg-brand/5 hover:text-brand-text focus-visible:ring-ring/50 flex h-12 items-center justify-center gap-1.5 rounded-lg border border-dashed text-[0.8rem] transition-colors outline-none focus-visible:ring-[3px]"
                >
                  <PlusIcon
                    aria-hidden="true"
                    className="size-3.5 transition-transform duration-300 group-hover:rotate-90 motion-reduce:transition-none"
                  />
                  Your logo here
                </Link>
              )
            )}
          </div>
        </section>
      ))}
      <Link
        to={ROUTES.SPONSOR}
        viewTransition={{ types: ["nav-forward"] }}
        className="group text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 mx-3 mt-1 mb-5 flex items-center justify-between rounded-lg p-2 text-[0.8rem] transition-colors outline-none focus-visible:ring-[3px]"
      >
        Become a sponsor
        <ArrowRightIcon
          aria-hidden="true"
          className="size-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
        />
      </Link>
    </div>
  </aside>
);
