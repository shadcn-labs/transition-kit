import type { ReactNode } from "react";

import { PageTransition } from "@/components/page-transition";
import { ROUTES } from "@/constants/routes";
import { BreadcrumbJsonLd } from "@/seo/json-ld";

export const SectionPage = ({
  title,
  description,
  path,
  children,
}: {
  title: string;
  description: string;
  path: string;
  children: ReactNode;
}) => (
  <div className="rail-wide flex flex-1 flex-col">
    <BreadcrumbJsonLd
      items={[
        { name: "Home", path: ROUTES.HOME },
        { name: title, path },
      ]}
    />
    <PageTransition>
      <header className="flex flex-col items-center border-b px-4 py-12 text-center md:px-8 md:py-16">
        <h1 className="text-3xl font-normal tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="text-muted-foreground mt-3 max-w-xl text-sm leading-relaxed text-balance sm:text-base">
          {description}
        </p>
      </header>
      {children}
    </PageTransition>
  </div>
);
