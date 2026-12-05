import { useRef } from 'react'
import { motion, useMotionValue, useTransform } from 'motion/react'
import { DURATION, SPRING_SOFT } from '../ui/motion'
import { TRIAL_DAYS } from '../trial'

// How far (px) or fast (px/s) a drag must go to count as a swipe.
const SWIPE_DISTANCE = 110
const SWIPE_SPEED = 650

// The card leaves in the direction of the mark: right for "known", left for
// "still learning". Moving on without marking is a plain fade.
const cardVariants = {
  enter: { opacity: 0, y: 12, scale: 0.98 },
  centre: { opacity: 1, x: 0, y: 0, scale: 1, transition: { ...SPRING_SOFT, opacity: { duration: DURATION.base } } },
  exit: (dir) =>
    dir === 'known'
      ? { opacity: 0, x: 180, rotate: 7, transition: { duration: 0.22, ease: 'easeIn' } }
      : dir === 'learning'
        ? { opacity: 0, x: -180, rotate: -7, transition: { duration: 0.22, ease: 'easeIn' } }
        : { opacity: 0, x: -20, transition: { duration: DURATION.fast, ease: 'easeIn' } },
}

/**
 * One flashcard. Tap (or Enter / Space) flips it; dragging it sideways
 * marks it, with a label that fades in to say which way is which.
 */
export default function Flashcard({ card, flipped, onFlip, subject, locked = false, guest = false, onUnlock, onSwipe }) {
  const status = card.status // 'known' | 'learning' | undefined
  const tier = card.tier || ''
  // A user's own custom cards are never locked, even for guests.
  const answerLocked = locked && !card.custom
  const canSwipe = !!onSwipe && !answerLocked

  const x = useMotionValue(0)
  const rotate = useTransform(x, [-240, 240], [-7, 7])
  const knowOpacity = useTransform(x, [24, SWIPE_DISTANCE], [0, 1])
  const learnOpacity = useTransform(x, [-SWIPE_DISTANCE, -24], [1, 0])
  const dragged = useRef(false)

  const flip = () => {
    // The click that ends a drag is not a tap.
    if (dragged.current) {
      dragged.current = false
      return
    }
    onFlip()
  }

  return (
    <motion.div
      className="flashcard-wrap"
      variants={cardVariants}
      initial="enter"
      animate="centre"
      exit="exit"
      style={{ x, rotate }}
      drag={canSwipe ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.75}
      dragSnapToOrigin
      onPointerDown={() => {
        dragged.current = false
      }}
      onDragStart={() => {
        dragged.current = true
      }}
      onDragEnd={(_, info) => {
        if (info.offset.x > SWIPE_DISTANCE || info.velocity.x > SWIPE_SPEED) onSwipe('known')
        else if (info.offset.x < -SWIPE_DISTANCE || info.velocity.x < -SWIPE_SPEED) onSwipe('learning')
      }}
    >
      {canSwipe && (
        <>
          <motion.span className="swipe-label is-known" style={{ opacity: knowOpacity }} aria-hidden="true">
            I know this
          </motion.span>
          <motion.span className="swipe-label is-learning" style={{ opacity: learnOpacity }} aria-hidden="true">
            Still learning
          </motion.span>
        </>
      )}

      {/* A div, not a <button>: the locked face contains its own button and
          buttons can't nest. Keyboard flip is handled here (Enter/Space)
          as well as by the global Space shortcut. */}
      <div
        className={'flashcard' + (flipped ? ' flipped' : '')}
        role="button"
        tabIndex={0}
        onClick={flip}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onFlip()
          }
        }}
        aria-label="Flashcard, activate to flip"
        aria-pressed={flipped}
      >
        <div className="flashcard-inner">
          <div className="face front">
            <div className="face-badges">
              {status === 'known' && <span className="tag is-known">Known</span>}
              {status === 'learning' && <span className="tag is-learning">Learning</span>}
              {tier.includes('HT') && <span className="tag">Higher tier</span>}
              {subject.onlyCode !== 'NA' && tier.includes(subject.onlyCode) && <span className="tag">{subject.onlyBadge}</span>}
            </div>
            <p className="face-label">Question</p>
            <p className="face-text q">{card.q}</p>
            <p className="face-hint">{answerLocked ? 'Answer locked. Tap to see why' : 'Tap to flip'}</p>
          </div>

          <div className={'face back' + (answerLocked ? ' locked' : '')}>
            {answerLocked ? (
              <div className="face-lock" onClick={(e) => e.stopPropagation()}>
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
                <p className="face-lock-title">Answer locked</p>
                <p className="face-lock-text">
                  {guest
                    ? `Guests get the first flashcard in each topic. Create a free account to start your ${TRIAL_DAYS}-day free trial and reveal every answer.`
                    : 'Unlock full access to reveal every answer, save your progress and use exam questions.'}
                </p>
                <button className="btn primary" onClick={() => onUnlock && onUnlock()}>
                  {guest ? 'Start free trial' : 'Unlock full access'}
                </button>
              </div>
            ) : (
              <>
                <p className="face-label">Answer</p>
                <p className="face-text a">{card.a}</p>
                <p className="face-hint">Tap to flip back</p>
              </>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
