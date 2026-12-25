import DodoPayments, { APIError } from "dodopayments";
import type { Payment } from "dodopayments/resources/payments";
import type { Subscription } from "dodopayments/resources/subscriptions";
import {
  and,
  desc,
  eq,
  gt,
  gte,
  isNull,
  lte,
  ne,
  notExists,
  or,
  sql,
} from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";

import { getDb } from "@/lib/db";
import type { Db } from "@/lib/db";
import {
  billingDispute,
  billingEntitlement,
  billingPayment,
  billingWebhook,
} from "@/lib/db/schema";
import { findPlan, isTeamSeatCount, PLANS, TEAM } from "@/lib/plans";
import type { Plan, PlanSlug } from "@/lib/plans";
import { findPaidTemplate, PAID_TEMPLATES } from "@/registry/paid-templates";
import type { PaidTemplate } from "@/registry/paid-templates";

const productIdsFor = (plans: readonly Plan[]) =>
  plans.flatMap((plan) => process.env[plan.env] || []);

const templateFor = (productIds: readonly string[]) =>
  PAID_TEMPLATES.find(({ env }) => {
    const productId = process.env[env];
    return Boolean(productId) && productIds.includes(productId as string);
  });

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export const getBillingConfigurationError = () => {
  if (!process.env.DODO_PAYMENTS_API_KEY) {
    return "Billing is not configured: DODO_PAYMENTS_API_KEY is missing.";
  }
  if (
    process.env.DODO_PAYMENTS_ENVIRONMENT !== "test_mode" &&
    process.env.DODO_PAYMENTS_ENVIRONMENT !== "live_mode"
  ) {
    return "Billing is not configured: DODO_PAYMENTS_ENVIRONMENT must be test_mode or live_mode.";
  }
  if (!process.env.DODO_PAYMENTS_WEBHOOK_KEY) {
    return "Billing is not ready: configure a verified Dodo webhook and DODO_PAYMENTS_WEBHOOK_KEY before taking payments.";
  }
  return null;
};

let dodo: DodoPayments | undefined;

export const getDodo = () => {
  if (!process.env.DODO_PAYMENTS_API_KEY) {
    throw new Error("Dodo API key is not configured");
  }
  const environment = process.env.DODO_PAYMENTS_ENVIRONMENT;
  if (environment !== "live_mode" && environment !== "test_mode") {
    throw new Error("Dodo environment is not configured");
  }
  dodo ??= new DodoPayments({
    bearerToken: process.env.DODO_PAYMENTS_API_KEY,
    environment,
    webhookKey: process.env.DODO_PAYMENTS_WEBHOOK_KEY,
  });
  return dodo;
};

export const appOrigin = () => {
  if (!process.env.BETTER_AUTH_URL) {
    throw new Error("BETTER_AUTH_URL is not configured");
  }
  return new URL(process.env.BETTER_AUTH_URL).origin;
};

export const isSameOrigin = (request: Request) =>
  request.headers.get("origin") === appOrigin();

export interface Buyer {
  id: string;
  email: string;
}

export const missingPlanProduct = (slug: PlanSlug) => {
  const env = findPlan(slug)?.env;
  return env && !process.env[env] ? env : null;
};

const startCheckout = async (
  buyer: Buyer | null,
  {
    cancelPath,
    metadata,
    productId,
    quantity = 1,
  }: {
    cancelPath: string;
    metadata: Record<string, string>;
    productId: string;
    quantity?: number;
  }
) => {
  const session = await getDodo().checkoutSessions.create(
    {
      cancel_url: `${appOrigin()}${cancelPath}`,
      customer: buyer ? { email: buyer.email } : undefined,
      metadata: { ...metadata, ...(buyer ? { user_id: buyer.id } : {}) },
      product_cart: [{ product_id: productId, quantity }],
      return_url: `${appOrigin()}/checkout/return`,
    },
    { idempotencyKey: crypto.randomUUID() }
  );
  if (!session.checkout_url) {
    throw new Error("The payment provider did not return a checkout URL.");
  }
  return session.checkout_url;
};

export const createTemplateCheckout = (
  buyer: Buyer | null,
  template: PaidTemplate
) => {
  const productId = process.env[template.env];
  if (!productId) {
    throw new Error(`Billing is not configured: ${template.env} is missing.`);
  }
  return startCheckout(buyer, {
    cancelPath: `/${template.name}`,
    metadata: { tk_template: template.name },
    productId,
  });
};

export const createCheckout = (
  buyer: Buyer | null,
  slug: PlanSlug,
  seats?: number
) => {
  const error = getBillingConfigurationError();
  if (error) {
    throw new Error(error);
  }
  const plan = findPlan(slug);
  if (!plan) {
    throw new Error(`Unknown plan: ${slug}`);
  }
  const missing = missingPlanProduct(slug);
  if (missing) {
    throw new Error(`Billing is not configured: ${missing} is missing.`);
  }
  if (slug === "team" && !isTeamSeatCount(seats)) {
    throw new Error(`Team needs ${TEAM.minSeats} to ${TEAM.maxSeats} seats.`);
  }
  const productId = process.env[plan.env];
  if (!productId) {
    throw new Error(`Billing is not configured: ${plan.env} is missing.`);
  }
  return startCheckout(buyer, {
    cancelPath: "/pricing",
    metadata: {
      tk_plan: slug,
      ...(slug === "team" && seats ? { tk_seats: String(seats) } : {}),
    },
    productId,
    quantity: slug === "team" && seats ? seats : 1,
  });
};

export interface CheckoutPayment {
  email: string;
  succeeded: boolean;
  /** Title of the template bought, if it wasn't a Pro plan. */
  template?: string;
}

export const getCheckoutPayment = async (
  paymentId: string
): Promise<CheckoutPayment | null> => {
  if (!/^[\w-]{1,128}$/u.test(paymentId)) {
    return null;
  }
  let payment: Payment;
  try {
    payment = await getDodo().payments.retrieve(paymentId);
  } catch (error) {
    if (
      error instanceof APIError &&
      error.status !== undefined &&
      error.status < 500
    ) {
      return null;
    }
    throw error;
  }
  const products = new Set(productIdsFor(PLANS));
  const cart = payment.product_cart?.map((item) => item.product_id) ?? [];
  const template = templateFor(cart);
  let ours = Boolean(template) || cart.some((id) => products.has(id));
  if (!ours && payment.subscription_id) {
    const subscription = await getDodo().subscriptions.retrieve(
      payment.subscription_id
    );
    ours = products.has(subscription.product_id);
  }
  if (!ours) {
    return null;
  }
  return {
    email: normalizeEmail(payment.customer.email),
    succeeded: payment.status === "succeeded",
    template: template?.title,
  };
};

const isActive = (email: string) =>
  and(
    eq(billingEntitlement.email, normalizeEmail(email)),
    eq(billingEntitlement.status, "active"),
    isNull(billingEntitlement.refundedAt),
    or(
      isNull(billingEntitlement.expiresAt),
      gt(billingEntitlement.expiresAt, Date.now())
    )
  );

/** Templates are sold separately, so buying one never counts as Pro. */
const grantsPro = (email: string) =>
  and(isActive(email), ne(billingEntitlement.kind, "template"));

const templatePurchases = (email: string) =>
  getDb()
    .select({ productId: billingEntitlement.productId })
    .from(billingEntitlement)
    .where(and(isActive(email), eq(billingEntitlement.kind, "template")));

export const getOwnedTemplates = async (email: string): Promise<string[]> => {
  const rows = await templatePurchases(email);
  const owned = new Set(
    rows.flatMap(({ productId }) => templateFor([productId])?.name ?? [])
  );
  return [...owned];
};

export const hasTemplateAccess = async (email: string, name: string) => {
  const template = findPaidTemplate(name);
  if (!template) {
    return false;
  }
  const owned = await getOwnedTemplates(email);
  return owned.includes(template.name);
};

export const hasProAccess = async (email: string) => {
  const [row] = await getDb()
    .select({ sourceId: billingEntitlement.sourceId })
    .from(billingEntitlement)
    .where(grantsPro(email))
    .limit(1);
  return Boolean(row);
};

export interface ActivePlan {
  slug: PlanSlug | null;
  kind: "subscription" | "lifetime" | "template";
  expiresAt: number | null;
  seats: number | null;
  purchasedAt: number;
}

export const getActivePlan = async (
  email: string
): Promise<ActivePlan | null> => {
  const rows = await getDb()
    .select({
      eventAt: billingEntitlement.eventAt,
      expiresAt: billingEntitlement.expiresAt,
      kind: billingEntitlement.kind,
      productId: billingEntitlement.productId,
      seats: billingEntitlement.seats,
    })
    .from(billingEntitlement)
    .where(grantsPro(email))
    .orderBy(desc(billingEntitlement.eventAt));
  const row = rows.find((item) => item.kind === "lifetime") ?? rows[0];
  if (!row) {
    return null;
  }
  const plan = PLANS.find((item) =>
    productIdsFor([item]).includes(row.productId)
  );
  return {
    expiresAt: row.expiresAt,
    kind: row.kind,
    purchasedAt: row.eventAt,
    seats: row.seats,
    slug: plan?.slug ?? null,
  };
};

export const billingCustomerId = async (email: string) => {
  const [row] = await getDb()
    .select({ customerId: billingEntitlement.customerId })
    .from(billingEntitlement)
    .where(eq(billingEntitlement.email, normalizeEmail(email)))
    .orderBy(desc(billingEntitlement.eventAt))
    .limit(1);
  return row?.customerId ?? null;
};

const PERIOD_SLACK_MS = 300_000;

const isPeriodDisputed = async (
  db: Db,
  subscriptionId: string,
  periodStart: number
) => {
  const newer = alias(billingPayment, "newer");
  const [disputed] = await db
    .select({ paymentId: billingPayment.paymentId })
    .from(billingPayment)
    .innerJoin(
      billingDispute,
      eq(billingDispute.paymentId, billingPayment.paymentId)
    )
    .where(
      and(
        eq(billingPayment.subscriptionId, subscriptionId),
        gte(billingPayment.createdAt, periodStart),
        notExists(
          db
            .select({ paymentId: newer.paymentId })
            .from(newer)
            .where(
              and(
                eq(newer.subscriptionId, billingPayment.subscriptionId),
                gt(newer.createdAt, billingPayment.createdAt),
                eq(newer.refunded, false)
              )
            )
        )
      )
    )
    .limit(1);
  return Boolean(disputed);
};

const subscriptionStatus = (subscription: Subscription, disputed: boolean) => {
  if (disputed) {
    return "disputed";
  }
  const plan = productIdsFor(
    PLANS.filter((item) => item.kind === "subscription")
  ).includes(subscription.product_id);
  const scheduledCancellation =
    subscription.status === "cancelled" &&
    subscription.cancel_at_next_billing_date;
  if (plan && (subscription.status === "active" || scheduledCancellation)) {
    return "active";
  }
  return subscription.status === "active" ? "inactive" : subscription.status;
};

const writeSubscription = async (
  db: Db,
  subscription: Subscription,
  eventType: string,
  eventAt: number
) => {
  const id = subscription.subscription_id;
  const [previous] = await db
    .select({
      eventAt: billingEntitlement.eventAt,
      refundedAt: billingEntitlement.refundedAt,
    })
    .from(billingEntitlement)
    .where(eq(billingEntitlement.sourceId, id))
    .limit(1);
  if (previous && previous.eventAt > eventAt) {
    return;
  }
  const expiry = Date.parse(subscription.next_billing_date);
  if (!Number.isFinite(expiry)) {
    throw new TypeError("Subscription has no valid expiry");
  }
  const [latestPayment] = await db
    .select({
      createdAt: billingPayment.createdAt,
      refunded: billingPayment.refunded,
    })
    .from(billingPayment)
    .where(eq(billingPayment.subscriptionId, id))
    .orderBy(desc(billingPayment.createdAt))
    .limit(1);
  const periodStart =
    Date.parse(subscription.previous_billing_date) - PERIOD_SLACK_MS;
  const currentPeriodRefunded = Boolean(
    latestPayment?.refunded && latestPayment.createdAt >= periodStart
  );
  const renewedAfterRefund =
    eventType === "subscription.renewed" &&
    previous?.refundedAt &&
    eventAt > previous.refundedAt &&
    !currentPeriodRefunded;
  let refundedAt = previous?.refundedAt ?? null;
  if (currentPeriodRefunded) {
    refundedAt = previous?.refundedAt ?? eventAt;
  } else if (renewedAfterRefund) {
    refundedAt = null;
  }
  const status = subscriptionStatus(
    subscription,
    await isPeriodDisputed(db, id, periodStart)
  );
  const values = {
    customerId: subscription.customer.customer_id,
    email: normalizeEmail(subscription.customer.email),
    eventAt,
    expiresAt: expiry,
    productId: subscription.product_id,
    refundedAt,
    status,
  };
  await db
    .insert(billingEntitlement)
    .values({ ...values, kind: "subscription", sourceId: id })
    .onConflictDoUpdate({
      set: values,
      setWhere: lte(billingEntitlement.eventAt, eventAt),
      target: billingEntitlement.sourceId,
    });
};

const teamSeats = (payment: Payment) => {
  const seatProductId = process.env[TEAM.seatEnv];
  const line = seatProductId
    ? payment.product_cart?.find((item) => item.product_id === seatProductId)
    : undefined;
  return line ? line.quantity : null;
};

const writePayment = async (db: Db, payment: Payment, eventAt: number) => {
  const email = normalizeEmail(payment.customer.email);
  const refunded = payment.refund_status === "full";
  await db
    .insert(billingPayment)
    .values({
      createdAt: Date.parse(payment.created_at),
      email,
      paymentId: payment.payment_id,
      refunded,
      subscriptionId: payment.subscription_id ?? null,
    })
    .onConflictDoUpdate({
      set: {
        refunded: sql`max(${billingPayment.refunded}, excluded.refunded)`,
      },
      target: billingPayment.paymentId,
    });
  const lifetime = productIdsFor(
    PLANS.filter((plan) => plan.kind === "one_time")
  ).find((productId) =>
    payment.product_cart?.some((item) => item.product_id === productId)
  );
  const template = templateFor(
    payment.product_cart?.map((item) => item.product_id) ?? []
  );
  const productId = lifetime ?? (template && process.env[template.env]);
  if (!productId) {
    return;
  }
  const [existing] = await db
    .select({
      eventAt: billingEntitlement.eventAt,
      refundedAt: billingEntitlement.refundedAt,
    })
    .from(billingEntitlement)
    .where(eq(billingEntitlement.sourceId, payment.payment_id))
    .limit(1);
  if (existing && existing.eventAt > eventAt) {
    return;
  }
  const [disputed] = await db
    .select({ paymentId: billingDispute.paymentId })
    .from(billingDispute)
    .where(eq(billingDispute.paymentId, payment.payment_id))
    .limit(1);
  let status = payment.status === "succeeded" ? "active" : "inactive";
  if (disputed) {
    status = "disputed";
  }
  const values = {
    email,
    eventAt,
    refundedAt: existing?.refundedAt ?? (refunded ? eventAt : null),
    status,
  };
  await db
    .insert(billingEntitlement)
    .values({
      ...values,
      customerId: payment.customer.customer_id,
      expiresAt: null,
      kind: lifetime ? "lifetime" : "template",
      productId,
      seats: teamSeats(payment),
      sourceId: payment.payment_id,
    })
    .onConflictDoUpdate({
      set: values,
      setWhere: lte(billingEntitlement.eventAt, eventAt),
      target: billingEntitlement.sourceId,
    });
};

const writeAdversePayment = async (
  db: Db,
  payment: Payment,
  dispute: boolean,
  eventAt: number
) => {
  if (dispute) {
    await db
      .insert(billingDispute)
      .values({ openedAt: eventAt, paymentId: payment.payment_id })
      .onConflictDoNothing();
  }
  await writePayment(db, payment, eventAt);
  if (!payment.subscription_id) {
    return;
  }
  const newerPaid = db
    .select({ paymentId: billingPayment.paymentId })
    .from(billingPayment)
    .where(
      and(
        eq(billingPayment.subscriptionId, payment.subscription_id),
        eq(billingPayment.refunded, false),
        gt(billingPayment.createdAt, Date.parse(payment.created_at))
      )
    );
  const latestEvent = sql`max(${billingEntitlement.eventAt}, ${eventAt})`;
  await db
    .update(billingEntitlement)
    .set(
      dispute
        ? { eventAt: latestEvent, status: "disputed" }
        : { eventAt: latestEvent, refundedAt: eventAt }
    )
    .where(
      and(
        eq(billingEntitlement.sourceId, payment.subscription_id),
        eq(billingEntitlement.email, normalizeEmail(payment.customer.email)),
        notExists(newerPaid)
      )
    );
};

export interface BillingEvent {
  type: string;
  timestamp: string;
  data: unknown;
}

export const applyBillingEvent = async (
  webhookId: string,
  event: BillingEvent
) => {
  const db = getDb();
  const [seen] = await db
    .select({ webhookId: billingWebhook.webhookId })
    .from(billingWebhook)
    .where(eq(billingWebhook.webhookId, webhookId))
    .limit(1);
  if (seen) {
    return;
  }
  const eventAt = Date.parse(event.timestamp);
  if (!Number.isFinite(eventAt)) {
    throw new TypeError("Invalid event timestamp");
  }
  const dispute = event.type === "dispute.opened";
  if (event.type.startsWith("subscription.")) {
    await writeSubscription(
      db,
      event.data as Subscription,
      event.type,
      eventAt
    );
  } else if (event.type === "payment.succeeded") {
    await writePayment(db, event.data as Payment, eventAt);
  } else if (event.type === "refund.succeeded" || dispute) {
    const { payment_id: paymentId } = event.data as { payment_id: string };
    const payment = await getDodo().payments.retrieve(paymentId);
    if (payment.refund_status === "full" || dispute) {
      await writeAdversePayment(db, payment, dispute, eventAt);
    }
  }
  await db
    .insert(billingWebhook)
    .values({ eventType: event.type, receivedAt: Date.now(), webhookId })
    .onConflictDoNothing();
};
