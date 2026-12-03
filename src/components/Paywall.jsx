import { motion } from "motion/react"
import { LogoMark } from "./Logo.jsx"
import { IconClose } from "./icons"
import { overlayMotion, sheetMotion } from "../ui/motion"
import { STRIPE_PAYMENT_LINK_MONTHLY, PRICE_MONTHLY, SUPPORT_EMAIL } from "../supabaseConfig.js"
import { TRIAL_DAYS } from "../trial"

// Add the buyer's email to a Stripe link so checkout is pre-filled.
function withEmail(url, email) {
  if (!url) return ""
  return url + (url.includes("?") ? "&" : "?") + "prefilled_email=" + encodeURIComponent(email || "")
}

/* The subscription dialog: what full access costs and the way to pay for it.
   Shown to a signed-in student during the free trial and after it ends. */
export default function Paywall({ email, trialDaysLeft = 0, onClose, onRefresh, onSignOut, refreshing }) {
  const monthly = withEmail(STRIPE_PAYMENT_LINK_MONTHLY, email)
  const onTrial = trialDaysLeft > 0

  return (
    <motion.div className="modal-overlay" onClick={onClose} {...overlayMotion}>
      <motion.div
        className="modal-card paywall"
        role="dialog"
        aria-modal="true"
        aria-labelledby="paywall-title"
        onClick={(e) => e.stopPropagation()}
        {...sheetMotion}
      >
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close"><IconClose size={18} /></button>

        <LogoMark size={44} />
        <span className={"tag " + (onTrial ? "is-accent" : "is-warn")}>
          {onTrial ? `Free trial · ${trialDaysLeft} ${trialDaysLeft === 1 ? "day" : "days"} left` : "Free trial ended"}
        </span>
        <h2 id="paywall-title" className="modal-title">{onTrial ? "Keep full access" : "Get full access"}</h2>
        <p className="modal-text">
          {onTrial
            ? "Everything is free until your trial ends. Subscribe to keep it after that."
            : `Your ${TRIAL_DAYS}-day free trial has ended. Subscribe to open everything again.`}
        </p>

        <div className="plan">
          <p className="figure">{PRICE_MONTHLY}<span> a month</span></p>
          <ul className="plan-points">
            <li>Every flashcard deck, quiz and exam question</li>
            <li>Every subject, on any device</li>
            <li>Cancel any time</li>
          </ul>
          {monthly ? (
            <a className="btn big primary" href={monthly}>Subscribe</a>
          ) : (
            <p className="plan-closed">
              Subscriptions aren&apos;t open yet. If you need access in the meantime, email{" "}
              <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
            </p>
          )}
        </div>

        <button type="button" className="text-link" onClick={onRefresh} disabled={refreshing}>
          {refreshing ? "Checking your payment…" : "Already paid? Check again"}
        </button>

        <p className="paywall-foot">
          Signed in as {email}.{" "}
          <button type="button" className="text-link" onClick={onSignOut}>Sign out</button>
          <br />
          Need help? <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
        </p>
      </motion.div>
    </motion.div>
  )
}
