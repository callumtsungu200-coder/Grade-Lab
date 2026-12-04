import { useEffect, useRef, useState } from "react"
import { motion } from "motion/react"
import Logo from "./Logo.jsx"
import Dither from "../ui/Dither"
import { IconArrowLeft } from "./icons"
import GoogleButton from "./GoogleButton"
import { supabase } from "../supabaseClient.js"
import { SUPPORT_EMAIL, TURNSTILE_SITE_KEY, isCaptchaEnabled } from "../supabaseConfig.js"
import { TRIAL_DAYS } from "../trial"
import { checkGoogle, forgetGoogleTrip, googleSeenOn, noteGoogleTrip, takeGoogleTripMessage } from "../googleSignIn"

// Load the Cloudflare Turnstile script once, on demand.
let turnstilePromise = null
function loadTurnstile() {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"))
  if (window.turnstile) return Promise.resolve()
  if (turnstilePromise) return turnstilePromise
  turnstilePromise = new Promise((resolve, reject) => {
    const s = document.createElement("script")
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
    s.async = true
    s.defer = true
    s.onload = () => resolve()
    s.onerror = () => reject(new Error("Turnstile failed to load"))
    document.head.appendChild(s)
  })
  return turnstilePromise
}

export default function AuthGate({ onDemo, recovery = false, onRecovered, onBack, backLabel = "Back to home", startMode = "login" }) {
  // modes: 'login' | 'signup' | 'reset' ; recovery prop shows the set-new-password form
  const [mode, setMode] = useState(startMode)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [info, setInfo] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [captchaToken, setCaptchaToken] = useState("")
  const captchaRef = useRef(null)
  const widgetIdRef = useRef(null)
  // Google shows once Supabase says the provider is on; until then a click
  // would land on an error page. The last answer shows it straight away.
  const [googleOn, setGoogleOn] = useState(googleSeenOn)
  const [leavingForGoogle, setLeavingForGoogle] = useState(false)

  const clearMsgs = () => {
    setError("")
    setInfo("")
  }

  useEffect(() => {
    if (recovery) return
    let live = true
    checkGoogle().then((on) => {
      if (live) setGoogleOn(on)
    })
    // A trip to Google that came back with an error says so here, once.
    const tripMessage = takeGoogleTripMessage()
    if (tripMessage) setError(tripMessage)
    // Back from Google's page, the browser may restore this page as it was left.
    const onPageShow = (e) => {
      if (!e.persisted) return
      setLeavingForGoogle(false)
      forgetGoogleTrip()
    }
    window.addEventListener("pageshow", onPageShow)
    return () => {
      live = false
      window.removeEventListener("pageshow", onPageShow)
    }
  }, [recovery])

  // No CAPTCHA here: Turnstile covers the email forms, and Google checks the person itself.
  const continueWithGoogle = async () => {
    clearMsgs()
    setLeavingForGoogle(true)
    noteGoogleTrip()
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin,
        // Always offer the choice of account, so a shared school computer
        // never signs someone in as whoever used it last.
        queryParams: { prompt: "select_account" },
      },
    })
    if (error) {
      forgetGoogleTrip()
      setLeavingForGoogle(false)
      setError("Google sign-in didn't open. Try again, or use your email and password.")
    }
    // Otherwise the browser is already on its way to Google.
  }

  // Render the Turnstile widget once (skipped when disabled or during recovery).
  // Its holder stays mounted while the form switches between log in, sign up
  // and reset, so the check is never lost part-way through.
  useEffect(() => {
    if (!isCaptchaEnabled || recovery) return
    let cancelled = false
    loadTurnstile()
      .then(() => {
        if (cancelled || !window.turnstile || !captchaRef.current || widgetIdRef.current !== null) return
        widgetIdRef.current = window.turnstile.render(captchaRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          theme: document.documentElement.dataset.theme === "dark" ? "dark" : "light",
          callback: (token) => setCaptchaToken(token),
          "expired-callback": () => setCaptchaToken(""),
          "error-callback": () => setCaptchaToken(""),
        })
      })
      .catch(() => {
        /* if the widget can't load, don't hard-block the user */
      })
    return () => {
      cancelled = true
      // The holder is about to leave the page; let the next mount draw a new widget.
      try {
        if (window.turnstile && widgetIdRef.current !== null) window.turnstile.remove(widgetIdRef.current)
      } catch {
        /* ignore */
      }
      widgetIdRef.current = null
    }
  }, [recovery])

  // Turnstile tokens are single-use — reset the widget after each attempt.
  const resetCaptcha = () => {
    setCaptchaToken("")
    try {
      if (window.turnstile && widgetIdRef.current !== null) window.turnstile.reset(widgetIdRef.current)
    } catch {
      /* ignore */
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    clearMsgs()

    // Require a passed CAPTCHA for anything that hits the auth endpoints.
    if (isCaptchaEnabled && !recovery && !captchaToken) {
      setError("Please complete the 'I'm human' check.")
      return
    }

    setBusy(true)
    try {
      if (recovery) {
        const { error } = await supabase.auth.updateUser({ password })
        if (error) throw error
        setInfo("Password updated. You're now signed in.")
        if (onRecovered) onRecovered()
      } else if (mode === "signup") {
        const first = firstName.trim()
        const last = lastName.trim()
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            captchaToken,
            data: {
              first_name: first,
              last_name: last,
              full_name: `${first} ${last}`.trim(),
            },
          },
        })
        if (error) throw error
        if (data.session) {
          // Email confirmation is off — the user is signed in immediately.
          // The auth listener in App takes over and shows the app.
          setInfo("Account created. Signing you in…")
        } else {
          // Email confirmation is on — they must confirm first.
          setInfo("Almost there. Check your email and click the confirmation link, then come back and log in.")
          setMode("login")
          setPassword("")
        }
      } else if (mode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin,
          captchaToken,
        })
        if (error) throw error
        setInfo("If that email has an account, we've sent a password-reset link. Check your inbox.")
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
          options: { captchaToken },
        })
        if (error) throw error
      }
    } catch (err) {
      const msg = err.message || "Something went wrong."
      if (/email not confirmed|confirm/i.test(msg)) {
        setError("Please confirm your email first: click the link we sent you, then log in.")
      } else {
        setError(msg)
      }
    } finally {
      setBusy(false)
      // Tokens can't be reused — refresh the widget for the next attempt.
      if (isCaptchaEnabled && !recovery) resetCaptcha()
    }
  }

  const setModeAndClear = (m) => {
    setMode(m)
    clearMsgs()
  }

  const title = recovery
    ? "Set a new password"
    : mode === "signup"
      ? "Create your account"
      : mode === "reset"
        ? "Reset your password"
        : "Welcome back"

  const sub = recovery
    ? "Enter a new password for your account."
    : mode === "signup"
      ? `Start your ${TRIAL_DAYS}-day free trial of everything. No card details needed.`
      : mode === "reset"
        ? "Enter your email and we'll send you a reset link."
        : "Log in to pick up right where you left off."

  const submitLabel = busy
    ? "Please wait…"
    : recovery
      ? "Save new password"
      : mode === "signup"
        ? "Create account"
        : mode === "reset"
          ? "Send reset link"
          : "Log in"

  return (
    <div className="gate brandfill">
      <Dither />
      <motion.div
        className="gate-card"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
      >
        {onBack && !recovery && (
          <button type="button" className="text-link gate-back" onClick={onBack}>
            <IconArrowLeft size={14} /> {backLabel}
          </button>
        )}
        <div className="gate-brand"><Logo /></div>

        {/* Log in / Sign up switch — hidden during reset and recovery */}
        {!recovery && mode !== "reset" && (
          <div className="seg gate-tabs" role="tablist" aria-label="Log in or sign up">
            {[["login", "Log in"], ["signup", "Sign up"]].map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={mode === id}
                className={"seg-item" + (mode === id ? " active" : "")}
                onClick={() => setModeAndClear(id)}
              >
                {mode === id && <motion.span layoutId="gate-tab-pill" className="seg-pill" transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }} />}
                <span className="seg-label">{label}</span>
              </button>
            ))}
          </div>
        )}

        <h1 className="gate-title">{title}</h1>
        <p className="gate-sub">{sub}</p>

        <form onSubmit={submit} className="gate-form">
          {mode === "signup" && !recovery && (
            <div className="name-row">
              <input
                type="text"
                className="input"
                placeholder="First name"
                aria-label="First name"
                value={firstName}
                autoComplete="given-name"
                required
                onChange={(e) => setFirstName(e.target.value)}
              />
              <input
                type="text"
                className="input"
                placeholder="Last name"
                aria-label="Last name"
                value={lastName}
                autoComplete="family-name"
                required
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          )}

          {!recovery && (
            <input
              type="email"
              className="input"
              placeholder="Email"
              aria-label="Email"
              value={email}
              autoComplete="email"
              required
              onChange={(e) => setEmail(e.target.value)}
            />
          )}

          {mode !== "reset" && (
            <div className="pw-wrap">
              <input
                type={showPassword ? "text" : "password"}
                className="input"
                placeholder={recovery ? "New password" : "Password"}
                aria-label={recovery ? "New password" : "Password"}
                value={password}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                required
                minLength={6}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="pw-toggle"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          )}

          {isCaptchaEnabled && !recovery && <div className="cf-turnstile-holder" ref={captchaRef} />}

          <button type="submit" className="btn big primary" disabled={busy}>
            {submitLabel}
          </button>
        </form>

        {error && <p className="form-error gate-msg" role="alert">{error}</p>}
        {info && <p className="form-info gate-msg" role="status">{info}</p>}

        {!recovery && mode === "signup" && (
          <p className="gate-legal">
            By creating an account you agree to the <a href="./terms.html" target="_blank" rel="noopener">Terms</a> and{" "}
            <a href="./privacy.html" target="_blank" rel="noopener">Privacy Policy</a>.
          </p>
        )}

        {!recovery && mode === "login" && (
          <button type="button" className="text-link gate-switch" onClick={() => setModeAndClear("reset")}>
            Forgot password?
          </button>
        )}

        {!recovery && mode === "reset" && (
          <button type="button" className="text-link gate-switch" onClick={() => setModeAndClear("login")}>
            <IconArrowLeft size={14} /> Back to log in
          </button>
        )}

        {!recovery && mode !== "reset" && (
          <>
            <p className="gate-or"><span>or</span></p>
            {googleOn && <GoogleButton onClick={continueWithGoogle} disabled={leavingForGoogle || busy} />}
            <button type="button" className="btn big gate-demo" onClick={onDemo}>
              Continue without an account
            </button>
          </>
        )}

        <p className="gate-support">
          Need help? <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
        </p>
      </motion.div>
    </div>
  )
}
