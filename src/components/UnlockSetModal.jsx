import { motion } from 'motion/react'
import Mascot from './Mascot'
import { IconClose } from './icons'
import { overlayMotion, sheetMotion } from '../ui/motion'
import { PRICE_MONTHLY } from '../supabaseConfig.js'
import { TRIAL_DAYS } from '../trial'

/* Shown when someone opens a deck, a quiz section or an exam-question
   section they can't use: a guest (who needs an account to start the free
   trial) or someone whose trial is over (who needs the subscription). */
export default function UnlockSetModal({ request, signedIn, guest = false, onUpgrade, onClose }) {
  return (
    <motion.div className="modal-overlay" onClick={onClose} {...overlayMotion}>
      <motion.div
        className="modal-card centred unlock-set"
        onClick={(e) => e.stopPropagation()}
        {...sheetMotion}
        role="dialog"
        aria-modal="true"
        aria-labelledby="unlock-set-title"
      >
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close"><IconClose size={18} /></button>

        <Mascot size={76} />
        <span className={'tag ' + (guest ? 'is-accent' : 'is-warn')}>{guest ? 'Guest mode' : 'Free trial ended'}</span>
        <h2 id="unlock-set-title" className="modal-title">
          {guest ? `Start your ${TRIAL_DAYS}-day free trial` : `Your ${TRIAL_DAYS}-day free trial has ended`}
        </h2>
        {guest ? (
          <p className="modal-text">
            As a guest you can try the first flashcard in each topic. Create a free account to open the rest
            of <strong>{request.label}</strong> and everything else for {TRIAL_DAYS} days. No card details needed.
          </p>
        ) : (
          <p className="modal-text">
            To open <strong>{request.label}</strong> and everything else in every subject, subscribe for{' '}
            {PRICE_MONTHLY} a month. Cancel any time.
          </p>
        )}
        <div className="unlock-actions">
          <button type="button" className="btn primary big" onClick={onUpgrade}>
            {guest ? 'Create free account' : signedIn ? `Subscribe for ${PRICE_MONTHLY} a month` : 'Create account to subscribe'}
          </button>
          <button type="button" className="btn ghost big" onClick={onClose}>Not now</button>
        </div>
      </motion.div>
    </motion.div>
  )
}
