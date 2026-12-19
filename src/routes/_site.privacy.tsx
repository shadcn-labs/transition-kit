import { createFileRoute, Link } from "@tanstack/react-router";

import { LegalPage, LegalSection } from "@/components/legal-page";
import { LINK } from "@/constants/links";
import { ROUTES } from "@/constants/routes";
import { SITE } from "@/constants/site";
import { PRO_SALES_OPEN } from "@/lib/plans";
import { createPageMetadata } from "@/seo/metadata";

const metadata = createPageMetadata({
  description: `What personal data ${SITE.NAME} collects, why, who processes it, and how to have it deleted.`,
  path: ROUTES.PRIVACY,
  title: "Privacy Policy",
});

const PrivacyPage = () => (
  <LegalPage
    path={ROUTES.PRIVACY}
    title="Privacy Policy"
    updated={PRO_SALES_OPEN ? "Dec 6, 2026" : "Dec 17, 2026"}
    intro={
      <p>
        {SITE.NAME} is operated by {SITE.AUTHOR.NAME} (&ldquo;we&rdquo;,
        &ldquo;us&rdquo;). This policy explains what we collect when you use
        this website and the {SITE.NAME} registry
        {PRO_SALES_OPEN && ", and transition-kit Pro"}.
      </p>
    }
  >
    <LegalSection title="Browsing the site and installing components">
      <p>
        You can read the docs and install the components without an account. We
        don&apos;t run advertising or third-party analytics trackers. Your theme
        choice and a few interface preferences are stored in your own browser
        (local storage and a cookie for the sidebar) and are never sent to us.
        Our hosting provider processes standard request data, such as IP address
        and user agent, to serve the site and protect it from abuse.
      </p>
    </LegalSection>
    {PRO_SALES_OPEN && (
      <>
        <LegalSection title="Accounts">
          <p>When you sign in to manage transition-kit Pro, we store:</p>
          <ul>
            <li>
              Your email address and name, and your profile picture if you sign
              in with Google.
            </li>
            <li>
              Session records, including the IP address and browser user agent
              of each session, so you stay signed in and we can detect misuse.
            </li>
            <li>
              Your Pro API keys. We store only a hash and a short prefix of each
              key, never the full key.
            </li>
          </ul>
          <p>
            Sign-in codes are sent by email through Resend. If you choose Google
            sign-in, Google shares your basic profile with us under its own
            privacy policy.
          </p>
        </LegalSection>
        <LegalSection title="Payments">
          <p>
            Purchases are processed by Dodo Payments, our merchant of record.
            Dodo collects your payment details, billing address and tax
            information directly; we never see or store your card number. Dodo
            sends us the details we need to grant access: your email, customer
            ID, the product and seats bought, payment and subscription status,
            and refunds or disputes. Dodo&apos;s handling of your data is
            covered by its own privacy policy.
          </p>
        </LegalSection>
        <LegalSection title="Why we use this data">
          <ul>
            <li>To sign you in and keep your account secure.</li>
            <li>
              To grant, renew and end Pro access, and to let your API key
              install Pro components.
            </li>
            <li>To handle refunds, disputes and support requests.</li>
            <li>To meet legal, tax and accounting obligations.</li>
          </ul>
          <p>
            We don&apos;t sell your personal data or use it for advertising.
          </p>
        </LegalSection>
        <LegalSection title="Who processes it">
          <ul>
            <li>Cloudflare: hosting and database.</li>
            <li>Dodo Payments: checkout, billing, tax and invoices.</li>
            <li>Resend: sign-in emails.</li>
            <li>Google: optional sign-in.</li>
          </ul>
        </LegalSection>
        <LegalSection title="How long we keep it">
          <p>
            Account data is kept while your account exists. Sessions expire
            automatically. Payment and entitlement records are kept as long as
            needed for your Pro access and for our legal and tax obligations,
            even after an account is deleted.
          </p>
        </LegalSection>
      </>
    )}
    <LegalSection title="Your rights">
      <p>
        You can ask for a copy of your data, a correction, or deletion
        {PRO_SALES_OPEN && " of your account"} by emailing{" "}
        <a href={`mailto:${LINK.EMAIL}`}>{LINK.EMAIL}</a>
        {PRO_SALES_OPEN && " from your account's email address"}. Depending on
        where you live, you may have further rights under local privacy law,
        including the right to complain to a data protection authority.
      </p>
    </LegalSection>
    <LegalSection title="Changes">
      <p>
        We&apos;ll update this page when our practices change and revise the
        date above. See also our <Link to={ROUTES.TERMS}>terms</Link>
        {PRO_SALES_OPEN && (
          <>
            {" "}
            and <Link to={ROUTES.REFUNDS}>refund policy</Link>
          </>
        )}
        .
      </p>
    </LegalSection>
  </LegalPage>
);

export const Route = createFileRoute("/_site/privacy")({
  component: PrivacyPage,
  head: () => metadata,
});
