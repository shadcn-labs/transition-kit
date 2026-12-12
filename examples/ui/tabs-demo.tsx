import { CheckIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/ui/tabs";

const plans = [
  {
    cta: "Start for free",
    description: "For side projects and trying things out.",
    features: ["3 projects", "Community support", "1 GB storage"],
    note: "No card required",
    price: "$0",
    value: "hobby",
  },
  {
    badge: "Popular",
    cta: "Upgrade to Pro",
    description: "For teams shipping to production every day.",
    features: ["Unlimited projects", "Email support", "100 GB storage"],
    note: "Billed monthly, cancel anytime",
    price: "$24",
    value: "pro",
  },
  {
    cta: "Contact sales",
    description: "For organisations with security and scale needs.",
    features: ["SSO and audit logs", "Dedicated support", "Unlimited storage"],
    note: "Annual contract",
    price: "Custom",
    value: "enterprise",
  },
];

export const TabsDemo = () => (
  <Tabs defaultValue="pro" className="w-full max-w-sm">
    <TabsList className="w-full">
      {plans.map((plan) => (
        <TabsTrigger key={plan.value} value={plan.value} className="capitalize">
          {plan.value}
        </TabsTrigger>
      ))}
    </TabsList>
    {plans.map((plan) => (
      <TabsContent
        key={plan.value}
        value={plan.value}
        className="border-border/60 bg-muted/50 rounded-[14px] border p-[3px]"
      >
        <div className="border-border/60 bg-card text-card-foreground rounded-[10px] border p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <p className="text-base font-medium capitalize">{plan.value}</p>
            {plan.badge ? (
              <span className="inline-flex h-5 items-center rounded-md border border-emerald-500/15 bg-emerald-500/10 px-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                {plan.badge}
              </span>
            ) : null}
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">
            {plan.price}
            {plan.price.startsWith("$") ? (
              <span className="text-muted-foreground text-sm font-normal tracking-normal">
                {" "}
                / month
              </span>
            ) : null}
          </p>
          <p className="text-muted-foreground mt-1 text-sm">
            {plan.description}
          </p>
          <ul className="border-border/60 mt-4 space-y-2 border-t pt-4 text-sm">
            {plan.features.map((feature) => (
              <li key={feature} className="flex items-center gap-2">
                <CheckIcon
                  aria-hidden
                  className="text-muted-foreground size-4"
                />
                {feature}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex items-center justify-between gap-3 py-2 pr-1 pl-3">
          <p className="text-muted-foreground truncate text-xs">{plan.note}</p>
          <Button
            size="sm"
            variant={plan.badge ? "default" : "outline"}
            className="h-7 rounded-md px-2.5 text-xs"
          >
            {plan.cta}
          </Button>
        </div>
      </TabsContent>
    ))}
  </Tabs>
);
