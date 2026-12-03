import { useMemo, useState } from "react"
import { motion } from "motion/react"
import Mascot from "./Mascot"
import Confetti from "../ui/Confetti"
import { setSetting } from "../settings.js"
import { overlayMotion, sheetMotion } from "../ui/motion"

const CHEERS = ["Brilliant work.", "Smashed it.", "That's how it's done.", "Another deck down.", "Nicely done."]

/** Shown when the last card of a deck is marked. Can be turned off in Settings. */
export default function DeckComplete({ count = 0, onClose }) {
  const [hide, setHide] = useState(false)
  const cheer = useMemo(() => CHEERS[Math.floor(Math.random() * CHEERS.length)], [])

  const close = () => {
    if (hide) setSetting("deckCelebration", false)
    onClose()
  }

  return (
    <motion.div className="modal-overlay" onClick={close} {...overlayMotion}>
      <Confetti />

      <motion.div
        className="modal-card centred"
        role="dialog"
        aria-modal="true"
        aria-labelledby="deck-done-title"
        onClick={(e) => e.stopPropagation()}
        {...sheetMotion}
      >
        <Mascot size={104} className="celebrate" />
        <h2 className="modal-title" id="deck-done-title">Deck complete</h2>
        <p className="modal-text">
          {cheer}
          {count > 0 && (
            <>
              {" "}You went through <b>{count}</b> {count === 1 ? "card" : "cards"} this round.
            </>
          )}
        </p>
        <button type="button" className="btn primary big" onClick={close} autoFocus>
          Keep going
        </button>
        <label className="check">
          <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />
          <span>Don&apos;t show this after each deck</span>
        </label>
      </motion.div>
    </motion.div>
  )
}
