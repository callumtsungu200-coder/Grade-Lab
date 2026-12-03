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

  let step = "looking up the customer in Stripe"
  try {
    // Checkout events carry the email. Subscription events carry only the
    // customer, so the email comes from Stripe.
    let email = change.email ?? null
    let stripeEmail: string | null = null
    if (!email && change.customerId) {
      const customer = await stripe.customers.retrieve(change.customerId)
      if (customer.deleted) {
        console.warn("[stripe-webhook] customer deleted in Stripe, so no email to match; nothing changed", about)
        return reply(200, { received: true, result: "skipped", reason: "customer_deleted" })
      }
      stripeEmail = customer.email
      email = normaliseEmail(stripeEmail)
    }
    if (!email) {
      console.warn("[stripe-webhook] no email for this customer; nothing changed", about)
      return reply(200, { received: true, result: "skipped", reason: "no_email" })
    }

    if (!change.paid) {
      step = "checking Stripe for another open subscription"
      if (await hasOpenSubscription(stripeEmail ?? email)) {
        console.log("[stripe-webhook] access kept: Stripe still shows an open subscription for this email", about)
        return reply(200, { received: true, result: "kept", reason: "open_subscription" })
      }
    }

    step = "updating profiles"
    const match = profileEmailFilter(email)
    const update = supabase.from("profiles").update({ paid: change.paid })
    const { data, error } = await (match.op === "ilike"
      ? update.ilike("email", match.value)
      : update.eq("email", match.value)
    ).select("id")
    if (error) throw new Error(error.message)

    const profiles = data?.length ?? 0
    if (profiles === 0) {
      // Usually someone who paid with a different email from their account.
      console.warn("[stripe-webhook] no account has this customer's email; nothing changed", { ...about, paid: change.paid })
      return reply(200, { received: true, result: "no_matching_account" })
    }
    console.log("[stripe-webhook] updated", { ...about, paid: change.paid, profiles })
    return reply(200, { received: true, result: "updated", paid: change.paid, profiles })
  } catch (err) {
    // 500 so that Stripe retries: these are outages or a wrong key, not bad events.
    console.error(`[stripe-webhook] failed while ${step}:`, reason(err), about)
    return reply(500, { error: `Failed while ${step}` })
  }
})
