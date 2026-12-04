import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  addressWithoutError,
  askGoogle,
  googleIsOn,
  googleNames,
  googleNameWhileSaving,
  noteGoogleTrip,
  saveGoogleNames,
  settleGoogleTrip,
  takeGoogleTripMessage,
  tripError,
  tripMessage,
} from './googleSignIn'
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './supabaseConfig.js'

function memoryStorage(): Storage {
  const data = new Map<string, string>()
  return {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (key) => {
      data.delete(key)
    },
    setItem: (key, value) => {
      data.set(key, String(value))
    },
  }
}

function stubWindow() {
  const win = {
    localStorage: memoryStorage(),
    sessionStorage: memoryStorage(),
    history: { state: null, replaceState: vi.fn() },
  }
  vi.stubGlobal('window', win)
  return win
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
  takeGoogleTripMessage()
})

const json = (status: number, body: unknown) =>
  vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify(body), { status }))

describe('googleIsOn', () => {
  it('reads the Google switch from Supabase auth settings', () => {
    expect(googleIsOn({ external: { email: true, google: true } })).toBe(true)
    expect(googleIsOn({ external: { email: true, google: false } })).toBe(false)
  })

  it('treats anything unexpected as off', () => {
    expect(googleIsOn(null)).toBe(false)
    expect(googleIsOn('google')).toBe(false)
    expect(googleIsOn({})).toBe(false)
    expect(googleIsOn({ external: { google: 'true' } })).toBe(false)
  })
})

describe('askGoogle', () => {
  it("asks the project's public auth settings with the anon key", async () => {
    const fetcher = json(200, { external: { google: true } })
    expect(await askGoogle(fetcher as unknown as typeof fetch)).toBe(true)
    expect(fetcher).toHaveBeenCalledWith(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_ANON_KEY } })
  })

  it('stays hidden while the provider is off or Supabase cannot be reached', async () => {
    expect(await askGoogle(json(200, { external: { google: false } }) as unknown as typeof fetch)).toBe(false)
    expect(await askGoogle(json(500, {}) as unknown as typeof fetch)).toBe(false)
    expect(await askGoogle((async () => Promise.reject(new Error('offline'))) as unknown as typeof fetch)).toBe(false)
  })

  it('keeps the last answer when the next check fails', async () => {
    const win = stubWindow()
    expect(await askGoogle(json(200, { external: { google: true } }) as unknown as typeof fetch)).toBe(true)
    expect(win.localStorage.getItem('gradelab-google-signin')).toBe('on')
    expect(await askGoogle(json(503, {}) as unknown as typeof fetch)).toBe(true)
    expect(await askGoogle(json(200, { external: { google: false } }) as unknown as typeof fetch)).toBe(false)
    expect(win.localStorage.getItem('gradelab-google-signin')).toBe('off')
  })
})

describe('tripError', () => {
  it('reads the error Supabase writes into the query and the fragment', () => {
    const both =
      'https://gradelab.netlify.app/?error=server_error&error_description=Database+error+saving+new+user' +
      '#error=server_error&error_description=Database+error+saving+new+user'
    expect(tripError(both)).toEqual({ error: 'server_error', code: '', description: 'Database error saving new user' })
    expect(tripError('https://gradelab.netlify.app/#error=access_denied&error_code=signup_disabled')).toEqual({
      error: 'access_denied',
      code: 'signup_disabled',
      description: '',
    })
  })

  it('finds nothing in an ordinary address or a successful return', () => {
    expect(tripError('https://gradelab.netlify.app/')).toBeNull()
    expect(tripError('https://gradelab.netlify.app/#access_token=abc&refresh_token=def')).toBeNull()
    expect(tripError('not an address')).toBeNull()
  })
})

describe('tripMessage', () => {
  it('says nothing when the person pressed Cancel at Google', () => {
    expect(tripMessage({ error: 'access_denied', code: '', description: 'The user denied the request' })).toBeNull()
  })

  it('passes on what went wrong and what to do next', () => {
    expect(tripMessage({ error: 'server_error', code: '', description: 'Database error saving new user' })).toBe(
      "Google sign-in didn't finish: Database error saving new user. Try again, or use your email and password.",
    )
    expect(tripMessage({ error: 'access_denied', code: 'signup_disabled', description: 'Signups not allowed for this instance.' })).toBe(
      "Google sign-in didn't finish: Signups not allowed for this instance. Try again, or use your email and password.",
    )
  })

  it('leaves out a missing or overlong reason', () => {
    const plain = "Google sign-in didn't finish. Try again, or use your email and password."
    expect(tripMessage({ error: 'server_error', code: '', description: '' })).toBe(plain)
    expect(tripMessage({ error: 'server_error', code: '', description: 'x'.repeat(121) })).toBe(plain)
  })
})

describe('addressWithoutError', () => {
  it('drops the error and the fragment, and keeps the rest', () => {
    expect(addressWithoutError('https://gradelab.netlify.app/?error=server_error&error_code=x&error_description=y#error=server_error')).toBe('/')
    expect(addressWithoutError('http://localhost:5173/app/?ref=abc&error=server_error#error=server_error')).toBe('/app/?ref=abc')
  })
})

describe('settleGoogleTrip', () => {
  const NOW = Date.parse('2026-12-04T12:00:00Z')
  const FAILED =
    'https://gradelab.netlify.app/?error=server_error&error_description=Database+error+saving+new+user' +
    '#error=server_error&error_description=Database+error+saving+new+user'

  let win: ReturnType<typeof stubWindow>
  beforeEach(() => {
    win = stubWindow()
  })

  it('keeps the message from a failed trip, once, and tidies the address', () => {
    noteGoogleTrip(NOW - 60_000)
    settleGoogleTrip(FAILED, NOW)
    expect(win.history.replaceState).toHaveBeenCalledWith(null, '', '/')
    expect(takeGoogleTripMessage()).toBe(
      "Google sign-in didn't finish: Database error saving new user. Try again, or use your email and password.",
    )
    expect(takeGoogleTripMessage()).toBeNull()
    expect(win.sessionStorage.getItem('gradelab-google-trip')).toBeNull()
  })

  it('tidies the address after Cancel without a message', () => {
    noteGoogleTrip(NOW - 60_000)
    settleGoogleTrip('https://gradelab.netlify.app/?error=access_denied#error=access_denied', NOW)
    expect(win.history.replaceState).toHaveBeenCalledWith(null, '', '/')
    expect(takeGoogleTripMessage()).toBeNull()
  })

  it('leaves an expired email link alone when no Google trip was started', () => {
    settleGoogleTrip(
      'https://gradelab.netlify.app/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired',
      NOW,
    )
    expect(win.history.replaceState).not.toHaveBeenCalled()
    expect(takeGoogleTripMessage()).toBeNull()
  })

  it('ignores a trip started too long ago', () => {
    noteGoogleTrip(NOW - 16 * 60_000)
    settleGoogleTrip(FAILED, NOW)
    expect(win.history.replaceState).not.toHaveBeenCalled()
    expect(takeGoogleTripMessage()).toBeNull()
  })

  it('leaves a successful return for the Supabase client', () => {
    noteGoogleTrip(NOW - 30_000)
    settleGoogleTrip('https://gradelab.netlify.app/#access_token=abc&refresh_token=def&token_type=bearer', NOW)
    expect(win.history.replaceState).not.toHaveBeenCalled()
    expect(win.sessionStorage.getItem('gradelab-google-trip')).toBeNull()
  })
})

const googleUser = (id: string, meta: Record<string, unknown>) => ({
  id,
  app_metadata: { provider: 'google', providers: ['google'] },
  user_metadata: { email: `${id}@example.com`, email_verified: true, ...meta } as Record<string, unknown>,
})

describe('googleNames', () => {
  it("splits Google's full name the way the Profile page splits a name", () => {
    expect(googleNames(googleUser('a', { full_name: 'Sam Jones', name: 'Sam Jones' }))).toEqual({ first_name: 'Sam', last_name: 'Jones' })
    expect(googleNames(googleUser('b', { name: ' Ana  María   Lima ' }))).toEqual({ first_name: 'Ana', last_name: 'María Lima' })
    expect(googleNames(googleUser('c', { full_name: 'Prince' }))).toEqual({ first_name: 'Prince', last_name: '' })
  })

  it('keeps to the 40 characters the Profile page allows', () => {
    const names = googleNames(googleUser('d', { full_name: 'Bartholomew Montgomery-Fitzwilliam Ravensworth' }))
    expect(`${names?.first_name} ${names?.last_name}`).toBe('Bartholomew Montgomery-Fitzwilliam Raven')
  })

  it('leaves alone an account that already has a first name', () => {
    expect(googleNames(googleUser('e', { full_name: 'Sam Jones', first_name: 'Sammy' }))).toBeNull()
  })

  it('leaves alone accounts made with email, and Google accounts with no name', () => {
    expect(googleNames({ app_metadata: { provider: 'email' }, user_metadata: { full_name: 'Sam Jones' } })).toBeNull()
    expect(googleNames(googleUser('f', {}))).toBeNull()
    expect(googleNames(null)).toBeNull()
  })
})

describe('saveGoogleNames', () => {
  type Auth = Parameters<typeof saveGoogleNames>[0]
  type Listener = Parameters<Auth['onAuthStateChange']>[0]

  function fakeAuth(updateUser = vi.fn(async (_attributes: unknown) => ({ data: {}, error: null }))) {
    let listener: Listener | null = null
    const auth: Auth = {
      onAuthStateChange: (callback) => {
        listener = callback
        return { data: { subscription: { unsubscribe() {} } } }
      },
      updateUser,
    }
    saveGoogleNames(auth)
    const emit = (event: string, user: ReturnType<typeof googleUser> | null) => listener?.(event, user ? { user } : null)
    return { updateUser, emit }
  }

  beforeEach(() => {
    vi.useFakeTimers()
  })

  it('saves the name once and lends it to the leaderboard until it lands', async () => {
    const { updateUser, emit } = fakeAuth()
    const user = googleUser('u-1', { full_name: 'Sam Jones' })
    emit('SIGNED_IN', user)
    emit('INITIAL_SESSION', user)
    expect(googleNameWhileSaving('u-1')).toBe('Sam Jones')
    expect(updateUser).not.toHaveBeenCalled()

    await vi.runAllTimersAsync()
    expect(updateUser).toHaveBeenCalledTimes(1)
    expect(updateUser).toHaveBeenCalledWith({ data: { first_name: 'Sam', last_name: 'Jones' } })

    emit('USER_UPDATED', { ...user, user_metadata: { ...user.user_metadata, first_name: 'Sam', last_name: 'Jones' } })
    expect(googleNameWhileSaving('u-1')).toBeUndefined()
  })

  it('tries again at the next sign-in event if the save fails', async () => {
    const updateUser = vi.fn(async (_attributes: unknown) => ({ data: {}, error: null }))
    updateUser.mockRejectedValueOnce(new Error('offline'))
    const { emit } = fakeAuth(updateUser)
    const user = googleUser('u-2', { full_name: 'Ana Lima' })
    emit('SIGNED_IN', user)
    await vi.runAllTimersAsync()
    expect(googleNameWhileSaving('u-2')).toBe('Ana Lima')

    emit('TOKEN_REFRESHED', user)
    await vi.runAllTimersAsync()
    expect(updateUser).toHaveBeenCalledTimes(2)
  })

  it('leaves email accounts and signed-out events alone', async () => {
    const { updateUser, emit } = fakeAuth()
    emit('SIGNED_IN', { ...googleUser('u-3', { full_name: 'Sam Jones' }), app_metadata: { provider: 'email', providers: ['email'] } })
    emit('SIGNED_OUT', null)
    await vi.runAllTimersAsync()
    expect(updateUser).not.toHaveBeenCalled()
    expect(googleNameWhileSaving('u-3')).toBeUndefined()
  })
})
