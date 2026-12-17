import { Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";

import { ROUTES } from "@/constants/routes";
import { PRO_SALES_OPEN } from "@/lib/plans";

const BADGE =
  "group bg-background/60 hover:bg-muted/50 focus-visible:ring-ring/50 inline-flex items-center gap-2.5 rounded-full border p-1 pr-3 text-sm backdrop-blur transition-colors outline-none focus-visible:ring-[3px]";

const Content = ({ label }: { label: string }) => (
  <>
    <span className="bg-brand-gradient text-brand-foreground rounded-full px-2 py-0.5 text-xs font-semibold">
      New
    </span>
    <span className="text-muted-foreground group-hover:text-foreground transition-colors">
      {label}
    </span>
    <ArrowRightIcon
      aria-hidden="true"
      className="text-muted-foreground size-3.5 transition-transform group-hover:translate-x-0.5"
    />
  </>
);

export const HeroBadge = () =>
  PRO_SALES_OPEN ? (
    <Link to={ROUTES.PRICING} className={BADGE}>
      <Content label="transition-kit Pro is here" />
    </Link>
  ) : (
    <Link
      to="/docs/$"
      params={{ _splat: "motion/notification-center" }}
      viewTransition={{ types: ["nav-forward"] }}
      className={BADGE}
    >
      <Content label="New: Notification Center" />
    </Link>
  );
