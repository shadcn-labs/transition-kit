import { Link } from "@tanstack/react-router";
import { ArrowRightIcon, CheckIcon } from "lucide-react";

import {
  BRAND_BUTTON,
  NEUTRAL_BUTTON,
} from "@/components/landing/button-styles";
import { SectionHeading } from "@/components/landing/section-heading";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";

const PERKS = [
  "Every Pro component, as source",
  "Installs with the shadcn CLI or MCP",
  "Commercial and client use",
  "Every Pro component we add next",
];

export const Pro = () => (
  <section className="rail">
    <SectionHeading
      title="Need more? Go Pro."
      description="Premium components on the same cores. Preview every one free in the docs; buy once you want the source."
    />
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
        <Button asChild sound="click" className={cn("px-4", BRAND_BUTTON)}>
          <Link to={ROUTES.PRICING}>
            See pricing
            <ArrowRightIcon aria-hidden="true" />
          </Link>
        </Button>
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
