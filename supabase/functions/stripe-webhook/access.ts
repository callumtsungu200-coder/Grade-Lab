/* What a Stripe webhook event means for an account's access.

   Pure functions only: no Deno APIs, no network, no URL imports. The Edge
   Function next door (index.ts) and the Vitest suite
   (src/stripeAccess.test.ts) both import this file exactly as it is.

   The terms promise that a subscriber keeps "full access until the end of
   the period you've paid for". Stripe already works that way: cancelling in
   the customer portal leaves the subscription `active` (with
   cancel_at_period_end set), and `customer.subscription.deleted` only arrives
   when the paid period runs out. So nothing here looks at
   cancel_at_period_end. Access follows what the subscription is, not what
   the customer has said they will do. */

/** The parts of a Stripe event this module reads. */
export interface StripeEventLike {
  type: string
  data?: { object?: unknown } | null
}

/** The value profiles.paid should take, and who it is for. */
export interface AccessChange {
  paid: boolean
  /** The buyer's email, lower-cased. Only checkout events carry one. */
  email?: string
  /** Stripe customer id. Subscription events carry only this, so the email
      has to be looked up from it. */
  customerId?: string
  /** The Grade Lab account that started the checkout: the payment link's
      client_reference_id. Only checkout events carry one. */
  userId?: string
  /** The subscription a checkout started, so its present status can be read
      back from Stripe. */
  subscriptionId?: string
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** An account id from a checkout's client_reference_id, or null. It is typed
    into a URL by the browser, so anything that is not a UUID is dropped. */
export function userIdOf(value: unknown): string | null {
  return typeof value === "string" && UUID.test(value.trim()) ? value.trim().toLowerCase() : null
}

/** How to match profiles.email with supabase-js: `.ilike()` or `.eq()`. */
export interface EmailFilter {
  op: "ilike" | "eq"
  value: string
}

/* Subscription statuses:
   https://docs.stripe.com/api/subscriptions/object#subscription_object-status */

/** Paid up, or in a Stripe trial: the account has access. */
const HAS_ACCESS = ["active", "trialing"]

/** Ended, or Stripe has given up collecting: no access. `paused` is a Stripe
    trial that ended with no payment method on file, so nothing is being paid. */
const NO_ACCESS = ["canceled", "unpaid", "incomplete_expired", "paused"]

/* Every other status is left alone. `past_due` and `incomplete` mean Stripe is
   still retrying or waiting for a payment, so the account keeps whatever
   access it already has until that settles one way or the other. */

/** true = has access, false = no access, null = leave the account as it is. */
export function accessForStatus(status: unknown): boolean | null {
  if (typeof status !== "string") return null
  if (HAS_ACCESS.includes(status)) return true
  if (NO_ACCESS.includes(status)) return false
  return null
}

/** Is a subscription with this status still a reason to keep access?
    True for the statuses that grant it, and for `past_due` (still retrying).
    index.ts asks this about a customer's other subscriptions before it
    removes access, so one ending never locks out someone who has another. */
export function keepsAccess(status: unknown): boolean {
  return accessForStatus(status) === true || status === "past_due"
}

/** Trimmed and lower-cased, or null when there is no usable email.
    Supabase Auth stores emails in lower case; Stripe keeps whatever the
    customer typed at checkout. */
export function normaliseEmail(value: unknown): string | null {
  if (typeof value !== "string") return null
  const email = value.trim().toLowerCase()
  return email === "" ? null : email
}

/** The filter that finds the profile for a normalised email.

    Normally `ilike`, used as an exact match that ignores case, so a profile
    stored as "Sam@Example.com" is still found. In an `ilike` pattern `%` and
    `_` are wildcards and both are legal in email addresses ("sam_jones@..."
    would otherwise also match "samxjones@..."), so they are escaped.

    PostgREST also turns every `*` in a like/ilike pattern into `%` and gives
    no way to escape it, so an address containing `*` is matched with a plain
    `eq` on the lower-cased email instead. */
export function profileEmailFilter(email: string): EmailFilter {
  if (email.includes("*")) return { op: "eq", value: email }
  return { op: "ilike", value: email.replace(/[\\%_]/g, "\\$&") }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : null
}

/** A customer id from an event field that is either the id or the expanded object. */
function customerIdOf(value: unknown): string | null {
  if (typeof value === "string") return value.trim() || null
  const id = asRecord(value)?.id
  return typeof id === "string" ? id.trim() || null : null
}

/** The change this event calls for, or null when nothing should change:
    an event type we don't act on, a status that is left alone, or an event
    that names neither an email nor a customer.

      checkout.session.completed      paid = true
      customer.subscription.updated   paid follows the status (see above)
      customer.subscription.deleted   paid = false */
export function accessChange(event: StripeEventLike): AccessChange | null {
  const object = asRecord(event?.data?.object)
  if (!object) return null

  if (event.type === "checkout.session.completed") {
    const email =
      normaliseEmail(asRecord(object.customer_details)?.email) ?? normaliseEmail(object.customer_email)
    const customerId = customerIdOf(object.customer)
    // Only a subscription checkout that is paid (or needs no payment yet, as
    // in a trial) opens access. Any other checkout on the Stripe account, or
    // one still waiting for its payment, changes nothing.
    if (typeof object.mode === "string" && object.mode !== "subscription") return null
    if (object.payment_status === "unpaid") return null
    const userId = userIdOf(object.client_reference_id)
    const subscriptionId = customerIdOf(object.subscription)
    if (!email && !customerId && !userId) return null
    return {
      paid: true,
      ...(email ? { email } : {}),
      ...(customerId ? { customerId } : {}),
      ...(userId ? { userId } : {}),
      ...(subscriptionId ? { subscriptionId } : {}),
    }
  }

  if (event.type === "customer.subscription.deleted" || event.type === "customer.subscription.updated") {
    const paid = event.type === "customer.subscription.deleted" ? false : accessForStatus(object.status)
    const customerId = customerIdOf(object.customer)
    if (paid === null || !customerId) return null
    return { paid, customerId }
  }

  return null
}
