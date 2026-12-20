import { Link } from "@tanstack/react-router";
import { ArrowRightIcon, CheckIcon } from "lucide-react";

import { NEUTRAL_BUTTON } from "@/components/landing/button-styles";
import { ProShowcase } from "@/components/landing/pro-showcase";
import { SectionHeading } from "@/components/landing/section-heading";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { PRO_RELEASES } from "@/lib/plans";
import { cn } from "@/lib/utils";
import { Button3D } from "@/registry/motion/button-3d";

const PERKS = [
  "Every Pro component, as source",
  "Installs with the shadcn CLI or MCP",
  "Commercial and client use",
  PRO_RELEASES,
];

export const Pro = () => (
  <section className="rail">
    <SectionHeading
      title="Need more? Go Pro."
      description="Premium components for pages people remember. Preview every one free in the docs; buy once you want the source."
    />
    <ProShowcase />
    <div className="flex flex-col gap-8 px-4 py-10 md:flex-row md:items-center md:justify-between md:px-8">
      <ul className="grid gap-3 text-sm sm:grid-cols-2 sm:gap-x-10">
        {PERKS.map((perk) => (
          <li key={perk} className="flex items-center gap-2.5">
            <CheckIcon aria-hidden="true" className="text-brand size-4" />
            {perk}
          </li>
        ))}
      </ul>
      <div className="flex shrink-0 flex-wrap gap-3">
        <Button3D asChild>
          <Link to={ROUTES.PRICING}>
            See pricing
            <ArrowRightIcon aria-hidden="true" />
          </Link>
        </Button3D>
        <Button
          asChild
          variant="secondary"
          sound="click"
          className={cn("px-4", NEUTRAL_BUTTON)}
        >
          <Link to={ROUTES.LICENSE}>License</Link>
        </Button>
      </div>
    </div>
  </section>
);
