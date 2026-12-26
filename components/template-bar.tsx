"use client";

import { Link } from "@tanstack/react-router";
import { ArrowLeftIcon, CheckIcon, CopyIcon } from "lucide-react";
import { useState } from "react";

import { openBillingDestination } from "@/components/billing-button";
import { ROUTES } from "@/constants/routes";
import { useAccount } from "@/hooks/use-account";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { installCommand } from "@/lib/agent-discovery/registry-items";
import { docsSplatForItem } from "@/lib/docs";
import { formatUsd } from "@/lib/plans";
import type { Template } from "@/lib/templates";

const ACTION =
  "bg-foreground text-background focus-visible:ring-ring/50 inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-3 font-medium whitespace-nowrap transition-opacity outline-none hover:opacity-85 disabled:pointer-events-none disabled:opacity-60 focus-visible:ring-[3px]";

const CopyCommand = ({ name }: { name: string }) => {
  const { copyToClipboard, isCopied } = useCopyToClipboard({ timeout: 1500 });
  const CopyStateIcon = isCopied ? CheckIcon : CopyIcon;
  return (
    <>
      <button
        type="button"
        onClick={() => copyToClipboard(installCommand(name))}
        className={ACTION}
      >
        <CopyStateIcon aria-hidden className="size-3.5" />
        {isCopied ? "Copied" : "Copy command"}
      </button>
      <span role="status" className="sr-only">
        {isCopied ? "Install command copied" : ""}
      </span>
    </>
  );
};

const BuyTemplate = ({ name, price }: { name: string; price: number }) => {
  const { account } = useAccount();
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (account?.templates?.includes(name)) {
    return <CopyCommand name={name} />;
  }

  const buy = async () => {
    setBusy(true);
    setErrorMessage(null);
    try {
      await openBillingDestination({ template: name });
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Billing is unavailable."
      );
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" disabled={busy} onClick={buy} className={ACTION}>
        {busy ? "Opening…" : `Buy for ${formatUsd(price)}`}
      </button>
      {errorMessage && (
        <p
          role="alert"
          className="bg-background text-destructive border-border absolute inset-x-0 bottom-full mb-2 rounded-lg border px-3 py-2 text-center text-xs"
        >
          {errorMessage}
        </p>
      )}
    </>
  );
};

/** Floats over a full-page template preview: the way back, and how to get it. */
export const TemplateBar = ({ template }: { template: Template }) => (
  <aside
    aria-label="Template"
    className="bg-background text-foreground border-border fixed bottom-4 left-1/2 z-40 flex w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-1 rounded-xl border p-1 text-sm shadow-[0_8px_30px_rgb(0_0_0/0.16)]"
  >
    <Link
      to={ROUTES.TEMPLATES}
      aria-label="All templates"
      className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring/50 grid size-8 shrink-0 place-items-center rounded-lg transition-colors outline-none focus-visible:ring-[3px]"
    >
      <ArrowLeftIcon aria-hidden className="size-4" />
    </Link>
    <span className="min-w-0 truncate pr-3 pl-1">{template.title}</span>
    {template.price === null ? (
      <>
        <Link
          to="/docs/$"
          params={{ _splat: docsSplatForItem(template.name) }}
          className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring/50 inline-flex h-8 shrink-0 items-center rounded-lg px-2 transition-colors outline-none focus-visible:ring-[3px]"
        >
          Docs
        </Link>
        <CopyCommand name={template.name} />
      </>
    ) : (
      <BuyTemplate name={template.name} price={template.price} />
    )}
  </aside>
);
