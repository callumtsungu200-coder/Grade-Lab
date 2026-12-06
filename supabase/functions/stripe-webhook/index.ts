// Supabase Edge Function: stripe-webhook
// Keeps profiles.paid in step with each customer's Stripe subscription.
//
//   checkout.session.completed      paid = true
//   customer.subscription.updated   paid = true   (active, trialing)
//                                   paid = false  (canceled, unpaid, incomplete_expired, paused)
//                                   no change     (past_due, incomplete: Stripe is still retrying)
//   customer.subscription.deleted   paid = false
//
// Someone who cancels in the Stripe portal keeps an active subscription until
// the period they paid for runs out; only then does Stripe send
// customer.subscription.deleted. So cancelling never cuts access short.
//
// Those rules live in ./access.ts, which is plain TypeScript and unit-tested
// (src/stripeAccess.test.ts). This file does the talking to Stripe and Supabase.
//
// Deploy (see the README for full steps):
//   supabase functions deploy stripe-webhook --no-verify-jwt
// Then open the function's URL in a browser. "Webhook signature verification
// failed" means it is live; a 401 means Supabase is checking for a login token
// again, which locks Stripe out (switch off "Verify JWT" for this function).
// In Stripe, the webhook endpoint must be sent all three events listed above.
// Set these secrets in Supabase (Edge Functions -> Secrets):
//   STRIPE_SECRET_KEY      = sk_live_... (or sk_test_...). It is used to read
//                            customers and subscriptions, so it must be a
//                            working key from the same mode as the webhook.
//   STRIPE_WEBHOOK_SECRET  = whsec_...   (from the Stripe webhook you create)
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided automatically.
//
// What Stripe gets back:
//   400  the signature did not verify (not from Stripe, or the wrong whsec_ secret)
//   500  Stripe or the database could not be reached; Stripe sends the event again later
//   200  everything else, including events that are ignored. The JSON body says
//        what was done; Stripe shows it against each delivery in its dashboard.

import Stripe from "https://esm.sh/stripe@14?target=deno"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { accessChange, keepsAccess, normaliseEmail, profileEmailFilter } from "./access.ts"

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, {
  apiVersion: "2024-06-20",
  httpClient: Stripe.createFetchHttpClient(),
})
const cryptoProvider = Stripe.createSubtleCryptoProvider()

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
)

function reply(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })
}

function reason(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

// Asked before access is removed: does Stripe still show a subscription that
// earns it, for any customer with this email? A Payment Link checkout creates
// a new Stripe customer each time, so one person can have several: a card that
// failed on the first try and worked on the second, or two subscriptions taken
// out by mistake. One of them ending must not lock out someone who is still
// paying on another. It also covers an old event arriving late, after the
// subscription has become active again.
async function hasOpenSubscription(stripeEmail: string): Promise<boolean> {
  // Stripe matches this filter case-sensitively, so ask for the email as Stripe
  // stores it and, if that is different, in lower case (how the app pre-fills it).
  for (const email of new Set([stripeEmail, stripeEmail.toLowerCase()])) {
    const customers = await stripe.customers.list({ email, limit: 100 })
    for (const customer of customers.data) {
      // Lists every subscription that has not been cancelled.
      const subscriptions = await stripe.subscriptions.list({ customer: customer.id, limit: 100 })
      if (subscriptions.data.some((subscription) => keepsAccess(subscription.status))) return true
    }
  }
  return false
}

// ---- Tables added by supabase-hardening.sql ---------------------------------
// profiles.stripe_customer_id and public.stripe_events. Until that file has been
// run the function carries on without them (matching by email, as before), so
// deploying this code first does not break payments.

/** Postgres/PostgREST codes for "that table or column is not there". */
const MISSING = ["42P01", "42703", "PGRST204", "PGRST205"]
function isMissing(error: { code?: string } | null): boolean {
  return !!error && MISSING.includes(error.code ?? "")
}

async function alreadyHandled(eventId: string): Promise<boolean> {
  const { data, error } = await supabase.from("stripe_events").select("id").eq("id", eventId).maybeSingle()
  if (isMissing(error)) return false
  if (error) throw new Error(error.message)
  return !!data
}

/** Recorded only once an event has been dealt with, so a failed attempt is retried. */
async function remember(eventId: string, type: string): Promise<void> {
  const { error } = await supabase.from("stripe_events").upsert({ id: eventId, type })
  if (error && !isMissing(error)) console.warn("[stripe-webhook] could not record the event id:", error.message)
}

async function profilesForCustomer(customerId: string): Promise<string[]> {
  const { data, error } = await supabase.from("profiles").select("id").eq("stripe_customer_id", customerId)
  if (isMissing(error)) return []
  if (error) throw new Error(error.message)
  return (data ?? []).map((row) => row.id)
}

async function linkCustomer(ids: string[], customerId: string): Promise<void> {
  const { error } = await supabase.from("profiles").update({ stripe_customer_id: customerId }).in("id", ids)
  if (error && !isMissing(error)) console.warn("[stripe-webhook] could not link the Stripe customer:", error.message)
}

async function customerHasOpenSubscription(customerId: string): Promise<boolean> {
  const subscriptions = await stripe.subscriptions.list({ customer: customerId, limit: 100 })
  return subscriptions.data.some((subscription) => keepsAccess(subscription.status))
}

Deno.serve(async (req) => {
  const body = await req.text()

  let event
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      req.headers.get("Stripe-Signature")!,
      Deno.env.get("STRIPE_WEBHOOK_SECRET")!,
      undefined,
      cryptoProvider,
    )
  } catch (err) {
    console.warn("[stripe-webhook] signature check failed:", reason(err))
    return new Response("Webhook signature verification failed", { status: 400 })
  }

  const change = accessChange(event)

  // For the logs. Stripe ids only: no emails and no payloads.
  const about = {
    event: event.id,
    type: event.type,
    status: (event.data?.object as unknown as Record<string, unknown> | undefined)?.status,
    customer: change?.customerId,
  }

  if (!change) {
    console.log("[stripe-webhook] ignored", about)
    return reply(200, { received: true, result: "ignored" })
  }

  let step = "checking whether this event was handled before"
  try {
    // Stripe delivers an event more than once now and then. One that has
    // already been handled is acknowledged and not applied again.
    if (await alreadyHandled(event.id)) {
      console.log("[stripe-webhook] duplicate delivery, nothing changed", about)
      return reply(200, { received: true, result: "duplicate" })
    }

    // An event says what was true when it was sent, and events can arrive
    // late or out of order. So before access is given, the subscription's
    // present status is read back from Stripe and that decides.
    let paid = change.paid
    const subscriptionId = change.subscriptionId ?? (event.type.startsWith("customer.subscription.") ? (event.data.object as { id?: string }).id : undefined)
    if (paid && subscriptionId) {
      step = "reading the subscription from Stripe"
      const current = await stripe.subscriptions.retrieve(subscriptionId)
      if (!keepsAccess(current.status)) {
        console.log("[stripe-webhook] stale event: the subscription no longer gives access; nothing changed", { ...about, now: current.status })
        await remember(event.id, event.type)
        return reply(200, { received: true, result: "skipped", reason: "stale_event" })
      }
    }

    step = "looking up the customer in Stripe"
    // Checkout events carry the email. Subscription events carry only the
    // customer, so the email comes from Stripe.
    let email = change.email ?? null
    let stripeEmail: string | null = null
    if (!email && change.customerId) {
      const customer = await stripe.customers.retrieve(change.customerId)
      if (!customer.deleted) {
        stripeEmail = customer.email
        email = normaliseEmail(stripeEmail)
      }
    }

    if (!paid) {
      step = "checking Stripe for another open subscription"
      if ((change.customerId && (await customerHasOpenSubscription(change.customerId))) || (email && (await hasOpenSubscription(stripeEmail ?? email)))) {
        console.log("[stripe-webhook] access kept: Stripe still shows an open subscription", about)
        await remember(event.id, event.type)
        return reply(200, { received: true, result: "kept", reason: "open_subscription" })
      }
    }

    step = "updating profiles"
    // Who is this for? In order of trust:
    //   1. the account that started the checkout (client_reference_id);
    //   2. the account already linked to this Stripe customer;
    //   3. the account with the customer's email (older checkouts only).
    // Matching on the linked customer means changing the email in Stripe's
    // portal, or paying with a parent's email, cannot detach a subscription
    // from its account.
    let ids: string[] = []
    if (change.userId) {
      const { data, error } = await supabase.from("profiles").select("id").eq("id", change.userId)
      if (error) throw new Error(error.message)
      ids = (data ?? []).map((row) => row.id)
    }
    if (ids.length === 0 && change.customerId) ids = await profilesForCustomer(change.customerId)
    if (ids.length === 0 && email) {
      const match = profileEmailFilter(email)
      const query = supabase.from("profiles").select("id")
      const { data, error } = await (match.op === "ilike" ? query.ilike("email", match.value) : query.eq("email", match.value))
      if (error) throw new Error(error.message)
      ids = (data ?? []).map((row) => row.id)
    }

    if (ids.length === 0) {
      // Usually someone who paid with a different email from their account,
      // through a link that did not carry the account id.
      console.warn("[stripe-webhook] no account matches this customer; nothing changed", { ...about, paid })
      await remember(event.id, event.type)
      return reply(200, { received: true, result: "no_matching_account" })
    }

    const { error } = await supabase.from("profiles").update({ paid }).in("id", ids)
    if (error) throw new Error(error.message)
    if (paid && change.customerId) await linkCustomer(ids, change.customerId)

    await remember(event.id, event.type)
    console.log("[stripe-webhook] updated", { ...about, paid, profiles: ids.length })
    return reply(200, { received: true, result: "updated", paid, profiles: ids.length })
  } catch (err) {
    // 500 so that Stripe retries: these are outages or a wrong key, not bad events.
    console.error(`[stripe-webhook] failed while ${step}:`, reason(err), about)
    return reply(500, { error: `Failed while ${step}` })
  }
})
