import { createFileRoute, Link } from "@tanstack/react-router";

import { LegalPage, LegalSection } from "@/components/legal-page";
import { LINK } from "@/constants/links";
import { ROUTES } from "@/constants/routes";
import { SITE } from "@/constants/site";
import { PRO_SALES_OPEN } from "@/lib/plans";
import { createPageMetadata } from "@/seo/metadata";

const metadata = createPageMetadata({
  description: PRO_SALES_OPEN
    ? `${SITE.NAME} components are free under the MIT License. transition-kit Pro is licensed for personal, commercial, and client work.`
    : `${SITE.NAME} components are free under the MIT License, for personal, commercial, and client work.`,
  path: ROUTES.LICENSE,
  title: "License",
});

const LicensePage = () => (
  <LegalPage
    path={ROUTES.LICENSE}
    title="License"
    updated={PRO_SALES_OPEN ? "Dec 25, 2026" : "Dec 17, 2026"}
    intro={
      <p>
        The {SITE.NAME} component library is open source under the MIT License.
        {PRO_SALES_OPEN &&
          " transition-kit Pro components are commercial and come with their own license, summarized below."}
      </p>
    }
  >
    <LegalSection
      title={PRO_SALES_OPEN ? "Free components (MIT)" : "Components (MIT)"}
    >
      <p>
        Every component, transition and style
        {PRO_SALES_OPEN && " not marked Pro"}. Use, copy, modify, and ship them
        anywhere, including commercial and client work. Keep the copyright
        notice with substantial copies of the code. The canonical text lives in
        the{" "}
        <a href={LINK.LICENSE} target="_blank" rel="noopener noreferrer">
          LICENSE file on GitHub
        </a>
        .
      </p>
    </LegalSection>
    {PRO_SALES_OPEN && (
      <>
        <LegalSection title="transition-kit Pro (commercial)">
          <p>You can:</p>
          <ul>
            <li>Use Pro components in personal projects.</li>
            <li>
              Use them in commercial products and in work you build for clients.
            </li>
            <li>
              Modify the source and ship the finished apps however you like.
            </li>
          </ul>
          <p>You can&apos;t:</p>
          <ul>
            <li>
              Redistribute or resell the Pro source as a component library,
              template, starter kit, or shadcn registry.
            </li>
            <li>
              Publish the Pro source in a public repository, or share your API
              key outside your license.
            </li>
          </ul>
        </LegalSection>
        <LegalSection title="Paid templates (commercial)">
          <p>
            Paid templates are sold one at a time and aren&apos;t part of any
            Pro plan. Each purchase is for one person, who can use and modify
            the template in personal, commercial and client projects, with the
            same limits on resharing the source as Pro.
          </p>
        </LegalSection>
        <LegalSection title="Seats and access">
          <ul>
            <li>
              <strong>Pro Annual</strong> is for one person. You can install Pro
              while your subscription is active; anything installed before it
              ends remains licensed for the projects you used it in.
            </li>
            <li>
              <strong>Lifetime</strong> is for one person, with Pro access that
              never expires, including future Pro components.
            </li>
            <li>
              <strong>Team</strong> is a Lifetime license for the number of
              seats bought (2 to 25), whose members share one team API key.
            </li>
          </ul>
          <p>
            All sales are final. Cancellations are covered in the{" "}
            <Link to={ROUTES.REFUNDS}>refund policy</Link> and{" "}
            <Link to={ROUTES.TERMS}>terms</Link>.
          </p>
        </LegalSection>
      </>
    )}
  </LegalPage>
);

export const Route = createFileRoute("/_site/license")({
  component: LicensePage,
  head: () => metadata,
});
