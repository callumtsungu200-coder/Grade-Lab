import { describe, expect, it } from 'vitest'
import {
  accessChange,
  accessForStatus,
  keepsAccess,
  normaliseEmail,
  profileEmailFilter,
  userIdOf,
} from '../supabase/functions/stripe-webhook/access'

/* The Stripe webhook's decisions (supabase/functions/stripe-webhook/access.ts).
   The events below are cut down to the fields the webhook reads. */

const checkout = (session: Record<string, unknown>) => ({
  type: 'checkout.session.completed',
  data: { object: { id: 'cs_1', object: 'checkout.session', ...session } },
})

const subscription = (what: 'updated' | 'deleted', fields: Record<string, unknown> = {}) => ({
  type: `customer.subscription.${what}`,
  data: { object: { id: 'sub_1', object: 'subscription', customer: 'cus_1', ...fields } },
})

describe('checkout.session.completed', () => {
  it('gives access to the email on the session', () => {
    const event = checkout({ customer: 'cus_1', customer_details: { email: 'sam@example.com' } })
    expect(accessChange(event)).toStrictEqual({ paid: true, email: 'sam@example.com', customerId: 'cus_1' })
  })

  it('uses customer_email when customer_details has no email', () => {
    expect(accessChange(checkout({ customer_details: { email: null }, customer_email: 'sam@example.com' }))).toStrictEqual({
      paid: true,
      email: 'sam@example.com',
    })
    expect(accessChange(checkout({ customer_details: null, customer_email: 'sam@example.com' }))).toStrictEqual({
      paid: true,
      email: 'sam@example.com',
    })
  })

  it('prefers the email the customer confirmed at checkout', () => {
    const event = checkout({ customer_details: { email: 'typed@example.com' }, customer_email: 'prefilled@example.com' })
    expect(accessChange(event)).toStrictEqual({ paid: true, email: 'typed@example.com' })
  })

  it('lower-cases and trims the email, because accounts are stored in lower case', () => {
    const event = checkout({ customer_details: { email: '  Sam.Jones@Example.COM ' } })
    expect(accessChange(event)).toStrictEqual({ paid: true, email: 'sam.jones@example.com' })
  })

  it('falls back to the customer when the session has no email', () => {
    expect(accessChange(checkout({ customer: 'cus_9', customer_details: { email: '' } }))).toStrictEqual({
      paid: true,
      customerId: 'cus_9',
    })
  })

  it('does nothing when the session names neither an email nor a customer', () => {
    expect(accessChange(checkout({}))).toBeNull()
    expect(accessChange(checkout({ customer: null, customer_details: { email: '   ' }, customer_email: null }))).toBeNull()
  })
})

describe('customer.subscription.deleted', () => {
  it('removes access for the customer', () => {
    expect(accessChange(subscription('deleted', { status: 'canceled' }))).toStrictEqual({
      paid: false,
      customerId: 'cus_1',
    })
  })

  it('removes access whatever status the payload carries', () => {
    expect(accessChange(subscription('deleted', { status: 'active' }))).toStrictEqual({ paid: false, customerId: 'cus_1' })
    expect(accessChange(subscription('deleted'))).toStrictEqual({ paid: false, customerId: 'cus_1' })
  })

  it('reads the id from an expanded customer object', () => {
    const event = subscription('deleted', { customer: { id: 'cus_7', object: 'customer', email: 'sam@example.com' } })
    expect(accessChange(event)).toStrictEqual({ paid: false, customerId: 'cus_7' })
  })

  it('does nothing without a customer', () => {
    expect(accessChange(subscription('deleted', { customer: null }))).toBeNull()
    expect(accessChange(subscription('deleted', { customer: '' }))).toBeNull()
    expect(accessChange(subscription('deleted', { customer: {} }))).toBeNull()
  })
})

describe('customer.subscription.updated', () => {
  it.each(['active', 'trialing'])('gives access when the status is %s', (status) => {
    expect(accessChange(subscription('updated', { status }))).toStrictEqual({ paid: true, customerId: 'cus_1' })
  })

  it.each(['canceled', 'unpaid', 'incomplete_expired', 'paused'])('removes access when the status is %s', (status) => {
    expect(accessChange(subscription('updated', { status }))).toStrictEqual({ paid: false, customerId: 'cus_1' })
  })

  it.each(['past_due', 'incomplete'])('leaves the account alone while Stripe is still collecting (%s)', (status) => {
    expect(accessChange(subscription('updated', { status }))).toBeNull()
  })

  it('leaves the account alone for a status it does not know', () => {
    expect(accessChange(subscription('updated', { status: 'something_new' }))).toBeNull()
    expect(accessChange(subscription('updated', { status: null }))).toBeNull()
    expect(accessChange(subscription('updated'))).toBeNull()
  })

  it('keeps access after the customer cancels, until the paid period ends', () => {
    // Cancelling in the portal: still active, flagged to end at the period end.
    const cancelling = subscription('updated', { status: 'active', cancel_at_period_end: true })
    expect(accessChange(cancelling)).toStrictEqual({ paid: true, customerId: 'cus_1' })
    // The period runs out: Stripe deletes the subscription.
    expect(accessChange(subscription('deleted', { status: 'canceled', cancel_at_period_end: true }))).toStrictEqual({
      paid: false,
      customerId: 'cus_1',
    })
  })

  it('does nothing without a customer', () => {
    expect(accessChange(subscription('updated', { status: 'active', customer: null }))).toBeNull()
    expect(accessChange(subscription('updated', { status: 'canceled', customer: undefined }))).toBeNull()
  })
})

describe('events the webhook does not act on', () => {
  it.each([
    'customer.subscription.created',
    'customer.deleted',
    'checkout.session.expired',
    'invoice.paid',
    'invoice.payment_failed',
  ])('ignores %s', (type) => {
    const object = { id: 'obj_1', customer: 'cus_1', status: 'active', customer_details: { email: 'sam@example.com' } }
    expect(accessChange({ type, data: { object } })).toBeNull()
  })

  it('ignores an event with nothing in it rather than throwing', () => {
    expect(accessChange({ type: 'customer.subscription.deleted' })).toBeNull()
    expect(accessChange({ type: 'customer.subscription.deleted', data: null })).toBeNull()
    expect(accessChange({ type: 'customer.subscription.updated', data: { object: null } })).toBeNull()
    expect(accessChange({ type: 'checkout.session.completed', data: { object: 'cs_1' } })).toBeNull()
  })
})

describe('accessForStatus', () => {
  it('sorts every Stripe subscription status', () => {
    const sorted = Object.fromEntries(
      ['active', 'trialing', 'past_due', 'incomplete', 'incomplete_expired', 'canceled', 'unpaid', 'paused'].map((s) => [
        s,
        accessForStatus(s),
      ]),
    )
    expect(sorted).toEqual({
      active: true,
      trialing: true,
      past_due: null,
      incomplete: null,
      incomplete_expired: false,
      canceled: false,
      unpaid: false,
      paused: false,
    })
  })

  it('leaves alone anything that is not a known status', () => {
    expect(accessForStatus('ACTIVE')).toBeNull()
    expect(accessForStatus(undefined)).toBeNull()
    expect(accessForStatus(1)).toBeNull()
  })
})

describe('keepsAccess', () => {
  it('counts a subscription that is paid up, on trial or still being retried', () => {
    expect(['active', 'trialing', 'past_due'].map(keepsAccess)).toEqual([true, true, true])
  })

  it('does not count one that has ended or never started', () => {
    expect(['canceled', 'unpaid', 'incomplete', 'incomplete_expired', 'paused', undefined].map(keepsAccess)).toEqual([
      false,
      false,
      false,
      false,
      false,
      false,
    ])
  })
})

describe('normaliseEmail', () => {
  it('trims and lower-cases', () => {
    expect(normaliseEmail(' Sam@Example.com\n')).toBe('sam@example.com')
  })

  it('is null when there is no email', () => {
    expect(normaliseEmail('')).toBeNull()
    expect(normaliseEmail('   ')).toBeNull()
    expect(normaliseEmail(null)).toBeNull()
    expect(normaliseEmail(undefined)).toBeNull()
    expect(normaliseEmail({ email: 'sam@example.com' })).toBeNull()
  })
})

describe('profileEmailFilter', () => {
  /* What Postgres does with an ilike pattern that arrives through PostgREST:
     PostgREST turns `*` into `%`; then `\` makes the next character literal,
     `%` matches any run of characters, `_` any single one, case is ignored. */
  function ilike(pattern: string, value: string): boolean {
    const literal = (c: string) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const chars = [...pattern.replace(/\*/g, '%')]
    let source = ''
    for (let i = 0; i < chars.length; i++) {
      if (chars[i] === '\\' && i + 1 < chars.length) source += literal(chars[++i])
      else if (chars[i] === '%') source += '.*'
      else if (chars[i] === '_') source += '.'
      else source += literal(chars[i])
    }
    return new RegExp(`^${source}$`, 'is').test(value)
  }

  /** Would the filter for `email` pick out a profile stored as `stored`? */
  function finds(email: string, stored: string): boolean {
    const filter = profileEmailFilter(email)
    return filter.op === 'eq' ? stored === filter.value : ilike(filter.value, stored)
  }

  it('matches an ordinary address exactly, ignoring case', () => {
    expect(profileEmailFilter('sam@example.com')).toEqual({ op: 'ilike', value: 'sam@example.com' })
    expect(finds('sam@example.com', 'sam@example.com')).toBe(true)
    expect(finds('sam@example.com', 'Sam@Example.com')).toBe(true)
    expect(finds('sam@example.com', 'sam@example.com.evil.test')).toBe(false)
    expect(finds('sam@example.com', 'xsam@example.com')).toBe(false)
  })

  it('escapes the wildcards that are legal in an email address', () => {
    expect(profileEmailFilter('sam_jones+gl@example.com')).toEqual({ op: 'ilike', value: 'sam\\_jones+gl@example.com' })
    expect(profileEmailFilter('100%@example.com')).toEqual({ op: 'ilike', value: '100\\%@example.com' })
    expect(profileEmailFilter('a\\b@example.com')).toEqual({ op: 'ilike', value: 'a\\\\b@example.com' })
  })

  it('never lets one address match somebody else', () => {
    // Unescaped, each of these patterns would match the other account.
    expect(ilike('sam_jones@example.com', 'samxjones@example.com')).toBe(true)
    expect(ilike('%@example.com', 'anyone@example.com')).toBe(true)
    expect(ilike('*@example.com', 'anyone@example.com')).toBe(true)

    expect(finds('sam_jones@example.com', 'sam_jones@example.com')).toBe(true)
    expect(finds('sam_jones@example.com', 'samxjones@example.com')).toBe(false)
    expect(finds('100%@example.com', '100%@example.com')).toBe(true)
    expect(finds('%@example.com', 'anyone@example.com')).toBe(false)
    expect(finds('a\\b@example.com', 'a\\b@example.com')).toBe(true)
    expect(finds('a\\_@example.com', 'a_@example.com')).toBe(false)
  })

  it('falls back to an exact match when the address contains *, which cannot be escaped', () => {
    expect(profileEmailFilter('*@example.com')).toEqual({ op: 'eq', value: '*@example.com' })
    expect(profileEmailFilter('a*_b@example.com')).toEqual({ op: 'eq', value: 'a*_b@example.com' })
    expect(finds('*@example.com', '*@example.com')).toBe(true)
    expect(finds('*@example.com', 'anyone@example.com')).toBe(false)
  })
})

describe('checkout tied to the account that started it', () => {
  const id = '3f2b8c1e-5a4d-4e6f-9a7b-0c1d2e3f4a5b'
  it('carries the account id from client_reference_id', () => {
    const event = checkout({ mode: 'subscription', payment_status: 'paid', customer: 'cus_1', subscription: 'sub_9', client_reference_id: id, customer_details: { email: 'parent@example.com' } })
    expect(accessChange(event)).toStrictEqual({ paid: true, email: 'parent@example.com', customerId: 'cus_1', userId: id, subscriptionId: 'sub_9' })
  })
  it('drops a client_reference_id that is not an account id', () => {
    for (const bad of ['', 'me', "'; drop table profiles;--", id + 'x', 42, null]) expect(userIdOf(bad)).toBeNull()
    expect(userIdOf(id.toUpperCase())).toBe(id)
  })
  it('ignores a checkout that is not a subscription, or is not paid', () => {
    expect(accessChange(checkout({ mode: 'payment', customer: 'cus_1', customer_details: { email: 'sam@example.com' } }))).toBeNull()
    expect(accessChange(checkout({ mode: 'setup', customer: 'cus_1', client_reference_id: id }))).toBeNull()
    expect(accessChange(checkout({ mode: 'subscription', payment_status: 'unpaid', customer: 'cus_1', client_reference_id: id }))).toBeNull()
  })
  it('accepts a trial checkout, which has nothing to pay yet', () => {
    expect(accessChange(checkout({ mode: 'subscription', payment_status: 'no_payment_required', client_reference_id: id }))).toStrictEqual({ paid: true, userId: id })
  })
})
