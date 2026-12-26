import { createFileRoute, Link, redirect } from "@tanstack/react-router";

import { Frame } from "@/components/frame";
import { LegalPage, LegalSection } from "@/components/legal-page";
import { LINK } from "@/constants/links";
import { ROUTES } from "@/constants/routes";
import { SITE } from "@/constants/site";
import { PRO_SALES_OPEN } from "@/lib/plans";
import { createPageMetadata } from "@/seo/metadata";

const metadata = createPageMetadata({
  description:
    "All transition-kit Pro sales are final. How cancelling works, and what to do about a billing mistake.",
  path: ROUTES.REFUNDS,
  title: "Refund Policy",
});

const billingSubject = encodeURIComponent("Billing mistake");

const RefundsPage = () => (
  <LegalPage
    path={ROUTES.REFUNDS}
    title="Refund Policy"
    updated="Dec 25, 2026"
    intro={
      <p>
        transition-kit Pro is sold by {SITE.AUTHOR.NAME}, with Dodo Payments as
        merchant of record. Because Pro gives you source code you keep, we
        don&apos;t offer refunds.
      </p>
    }
  >
    <Frame label="The short version" innerClassName="text-foreground">
      <p>
        All sales are final. We don&apos;t offer refunds on Pro, Lifetime or
        Team, so try the free live previews before you buy.
      </p>
    </Frame>
    <LegalSection title="Pro Annual (subscription)">
      <ul>
        <li>
          Cancel anytime from <strong>Manage billing</strong> on your{" "}
          <Link to={ROUTES.ACCOUNT}>account</Link>. Your subscription won&apos;t
          renew, and Pro stays active until the end of the year you&apos;ve paid
          for.
        </li>
        <li>
          Cancelling doesn&apos;t refund the current year, and renewals
          aren&apos;t refunded. Cancel before your renewal date to avoid the
          next charge.
        </li>
        <li>
          Pro components you installed while subscribed stay in your projects.
          You just can&apos;t install new ones after access ends.
        </li>
      </ul>
    </LegalSection>
    <LegalSection title="Lifetime and Team (one-time)">
      <p>
        One-time purchases are final, whether or not you&apos;ve installed any
        Pro source. This includes unused Team seats.
      </p>
    </LegalSection>
    <LegalSection title="Paid templates (one-time)">
      <p>
        Template purchases are final too. Every template has a full live
        preview, so try it before you buy.
      </p>
    </LegalSection>
    <LegalSection title="Billing mistakes">
      <p>
        If you were charged twice or charged the wrong amount, email{" "}
        <a href={`mailto:${LINK.EMAIL}?subject=${billingSubject}`}>
          {LINK.EMAIL}
        </a>{" "}
        with your order or invoice ID from the Dodo Payments receipt, and
        we&apos;ll correct it.
      </p>
    </LegalSection>
    <LegalSection title="Chargebacks">
      <p>
        Please contact us before opening a chargeback. We can usually sort
        things out faster than your bank, and a chargeback immediately removes
        Pro access while it&apos;s reviewed.
      </p>
    </LegalSection>
    <LegalSection title="Your consumer rights">
      <p>
        Nothing here limits rights you have under the consumer laws where you
        live, including any right to a refund the law gives you.
      </p>
    </LegalSection>
  </LegalPage>
);

export const Route = createFileRoute("/_site/refunds")({
  beforeLoad: () => {
    if (!PRO_SALES_OPEN) {
      throw redirect({ href: ROUTES.DOCS });
    }
  },
  component: RefundsPage,
  head: () => metadata,
});
