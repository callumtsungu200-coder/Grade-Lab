/* Sign in with Google, through Supabase Auth.

   The sign-in screen offers Google only once the provider is switched on in
   Supabase (Authentication > Sign In / Providers > Google). Before that a
   click would end on Supabase's error page, so the screen asks Supabase's
   public auth settings first and remembers the answer on the device.

   The trip to Google leaves the app and comes back to its address. If it
   comes back with an error, settleGoogleTrip() keeps the message for the
   sign-in screen and tidies the address. Only a trip this tab started
   counts, so email sign-in, password reset and their links are left alone.

   A Google account arrives with one full name, where an email sign-up gives
   a first and a last name. saveGoogleNames() splits it the way the Profile
   page splits a name and saves it once, so both kinds of account are greeted
   and ranked alike. */

import { SUPABASE_ANON_KEY, SUPABASE_URL } from './supabaseConfig.js'

/** 'on' or 'off': Supabase's last answer, so the button can show at once. */
const SEEN_KEY = 'gradelab-google-signin'
/** When this tab last left for Google, in ms since 1970. */
const TRIP_KEY = 'gradelab-google-trip'
/** A trip older than this is stale: the page it left from is not coming back. */
const TRIP_MAX_MS = 15 * 60 * 1000

type StoreName = 'localStorage' | 'sessionStorage'

function read(store: StoreName, key: string): string | null {
  try {
    return window[store].getItem(key)
  } catch {
    return null
  }
}

function write(store: StoreName, key: string, value: string | null): void {
  try {
    if (value === null) window[store].removeItem(key)
    else window[store].setItem(key, value)
  } catch {
    /* no storage (private mode, or not a browser): nothing to remember */
  }
}

/* ------------------------------------------------ Is Google switched on? */

/** Whether Supabase's public auth settings (GET /auth/v1/settings) have the Google provider on. */
export function googleIsOn(settings: unknown): boolean {
  if (!settings || typeof settings !== 'object') return false
  const external = (settings as { external?: unknown }).external
  return !!external && typeof external === 'object' && (external as Record<string, unknown>).google === true
}

/** Dev only: `localStorage.setItem('gradelab-dev-google', '1')` under
    `npm run dev` shows the button while the provider is off, to preview it.
    Dead code in builds. */
function devShowsGoogle(): boolean {
  return import.meta.env.DEV && read('localStorage', 'gradelab-dev-google') === '1'
}

/** What Supabase said last time on this device. */
export function googleSeenOn(): boolean {
  return devShowsGoogle() || read('localStorage', SEEN_KEY) === 'on'
}

/** Asks Supabase whether Google sign-in is on and remembers the answer.
    If Supabase can't be reached, the last answer stands. */
export async function askGoogle(fetcher: typeof fetch = fetch): Promise<boolean> {
  try {
    const res = await fetcher(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_ANON_KEY } })
    if (!res.ok) return googleSeenOn()
    const on = googleIsOn(await res.json())
    write('localStorage', SEEN_KEY, on ? 'on' : 'off')
    return on || devShowsGoogle()
  } catch {
    return googleSeenOn()
  }
}

let asked: Promise<boolean> | null = null

/** askGoogle(), once per page load. */
export function checkGoogle(): Promise<boolean> {
  if (!asked) asked = askGoogle()
  return asked
}

/* ------------------------------------------------- The trip to Google */

/** Call just before leaving for Google. */
export function noteGoogleTrip(now: number = Date.now()): void {
  write('sessionStorage', TRIP_KEY, String(now))
}

/** The trip didn't happen after all: the redirect failed, or the page came
    back from the browser's cache. */
export function forgetGoogleTrip(): void {
  write('sessionStorage', TRIP_KEY, null)
}

export interface TripError {
  error: string
  code: string
  description: string
}

/** The error Supabase put in the address it sent the browser back to, if
    any. Supabase writes it into both the query and the #fragment. */
export function tripError(href: string): TripError | null {
  let url: URL
  try {
    url = new URL(href)
  } catch {
    return null
  }
  const params = new URLSearchParams(url.hash.slice(1))
  url.searchParams.forEach((value, key) => params.set(key, value))
  const error = params.get('error') ?? ''
  const code = params.get('error_code') ?? ''
  const description = params.get('error_description') ?? ''
  return error || code || description ? { error, code, description } : null
}

/** What the sign-in screen says after a failed trip. Null when the person
    pressed Cancel at Google, which Supabase passes on as access_denied with
    no code of its own. */
export function tripMessage(err: TripError): string | null {
  if (err.error === 'access_denied' && !err.code) return null
  const reason = err.description.trim().replace(/[\s.]+$/, '')
  const detail = reason && reason.length <= 120 ? `: ${reason}` : ''
  return `Google sign-in didn't finish${detail}. Try again, or use your email and password.`
}

/** The address without the error Supabase added, for history.replaceState. */
export function addressWithoutError(href: string): string {
  const url = new URL(href)
  for (const key of ['error', 'error_code', 'error_description']) url.searchParams.delete(key)
  return url.pathname + url.search
}

let tripMessageForScreen: string | null = null

/** Run once when the app starts, before the Supabase client reads the
    address. If this page is the way back from a Google trip that failed,
    keep the message for the sign-in screen and take the error out of the
    address bar. Every other address is left as it is. */
export function settleGoogleTrip(
  href: string = typeof window === 'undefined' ? '' : window.location.href,
  now: number = Date.now(),
): void {
  const left = Number(read('sessionStorage', TRIP_KEY))
  forgetGoogleTrip()
  if (!left || now - left > TRIP_MAX_MS) return
  const err = tripError(href)
  if (!err) return
  tripMessageForScreen = tripMessage(err)
  try {
    window.history.replaceState(window.history.state, '', addressWithoutError(href))
  } catch {
    /* the address keeps the error; nothing else depends on it */
  }
}

/** The message from a failed Google trip, once. */
export function takeGoogleTripMessage(): string | null {
  const message = tripMessageForScreen
  tripMessageForScreen = null
  return message
}

/* ------------------------------------------------------------ Names */

interface AccountLike {
  app_metadata?: { provider?: unknown } | null
  user_metadata?: Record<string, unknown> | null
}

/** First and last name to save for an account made with Google that has no
    first name yet: Google's one full name, split the way the Profile page
    splits a name. Null for every other account. */
export function googleNames(user: AccountLike | null | undefined): { first_name: string; last_name: string } | null {
  if (!user || user.app_metadata?.provider !== 'google') return null
  const meta = user.user_metadata ?? {}
  if (typeof meta.first_name === 'string' && meta.first_name.trim()) return null
  const full = [meta.full_name, meta.name].find((v): v is string => typeof v === 'string' && v.trim() !== '')
  if (!full) return null
  const [first, ...rest] = full.trim().slice(0, 40).trim().split(/\s+/)
  return { first_name: first, last_name: rest.join(' ') }
}

interface AuthLike {
  onAuthStateChange(callback: (event: string, session: { user: AccountLike & { id: string } } | null) => void): unknown
  updateUser(attributes: { data: { first_name: string; last_name: string } }): Promise<unknown>
}

const nameWhileSaving = new Map<string, string>()
const saving = new Set<string>()

/** Saves Google's name as the account's first and last name, once. Until
    that lands, googleNameWhileSaving() has it for the leaderboard, which
    would otherwise fall back to the email address. */
export function saveGoogleNames(auth: AuthLike): void {
  auth.onAuthStateChange((_event, session) => {
    const user = session?.user
    if (!user) return
    const names = googleNames(user)
    if (!names) {
      nameWhileSaving.delete(user.id)
      return
    }
    nameWhileSaving.set(user.id, `${names.first_name} ${names.last_name}`.trim())
    if (saving.has(user.id)) return
    saving.add(user.id)
    // A Supabase call made inside this callback can deadlock it, so step out first.
    setTimeout(async () => {
      try {
        await auth.updateUser({ data: names })
      } catch {
        /* tried again at the next sign-in event */
      } finally {
        saving.delete(user.id)
      }
    }, 0)
  })
}

/** The Google name of an account whose names are still being saved. */
export function googleNameWhileSaving(id: string): string | undefined {
  return nameWhileSaving.get(id)
}
