import { AnimatePresence, motion } from 'motion/react'
import Flashcard from './Flashcard.jsx'
import Empty from './Empty'
import { IconArrowLeft, IconChevronLeft, IconChevronRight, IconShuffle } from './icons'
import { Meter, Track } from '../ui/progress'

// Above this many cards a segment per card is too fine to read; show one bar.
const TRACK_LIMIT = 60

/**
 * The flashcard screen. One card at a time, with a track above it showing
 * every card in the deck (green once known, amber while learning), so each
 * mark visibly moves the deck forward. Cards can be flipped with a tap or
 * Space, and marked with the two buttons, K / J, or a swipe.
 */
export default function StudyView({
  subject,
  session,
  progress,
  flipped,
  setFlipped,
  mode,
  onChangeMode,
  onBack,
  onNext,
  onPrev,
  onMark,
  onShuffle,
  leaving = null,
  locked = false,
  guest = false,
  onUnlock,
}) {
  const total = session.cards.length
  const index = Math.min(session.index, Math.max(0, total - 1))
  const card = total ? session.cards[index] : null
  const topicName =
    session.topicCode === 'ALL'
      ? 'Every topic'
      : session.topicCode === 'DUE'
        ? 'Due for review'
        : session.topicCode === 'MOCK'
          ? session.title
          : (subject.topics.find((t) => t.code === session.topicCode)?.name ?? '')
  const code = session.topicCode === 'ALL' ? 'All' : session.topicCode === 'DUE' ? 'Review' : session.topicCode === 'MOCK' ? 'PPE' : session.topicCode
  const filterable = session.topicCode !== 'DUE' && session.topicCode !== 'MOCK'

  // How this deck stands right now.
  const marks = session.cards.map((c) => progress[c.id])
  const knownN = marks.filter((m) => m === 'known').length
  const learnN = marks.filter((m) => m === 'learning').length
  const leftN = Math.max(0, total - knownN - learnN)

  return (
    <section className="study" data-subj={subject.id}>
      <header className="study-head">
        <button className="btn ghost" onClick={onBack}>
          <IconArrowLeft size={15} /> Topics
        </button>
        <div className="study-title">
          <span className="tag">{code}</span>
          <h1>{topicName}</h1>
        </div>
        <div className="study-tools">
          {filterable && (
            <select className="select" value={mode} onChange={(e) => onChangeMode(e.target.value)} aria-label="Filter cards">
              <option value="all">All cards</option>
              <option value="learning">Learning + new</option>
              <option value="unseen">Not seen only</option>
              <option value="known">Known only</option>
            </select>
          )}
          <button className="icon-btn" onClick={onShuffle} title="Shuffle" aria-label="Shuffle">
            <IconShuffle size={16} />
          </button>
        </div>
      </header>

      <div className="study-progress">
        {total > 0 && total <= TRACK_LIMIT ? (
          <Track marks={marks} current={index} label={`${knownN} known, ${learnN} learning, ${leftN} not marked`} />
        ) : (
          <Meter known={knownN} learning={learnN} total={total} />
        )}
        <p className="study-count">
          <span>
            Card {total ? index + 1 : 0} of {total}
          </span>
          <span className="study-tally meta-row">
            <span><b className="is-known">{knownN}</b> known</span>
            <span><b className="is-learning">{learnN}</b> learning</span>
            <span><b>{leftN}</b> to go</span>
          </span>
        </p>
      </div>

      <div className="study-stage">
        <button className="icon-btn study-arrow" onClick={onPrev} aria-label="Previous card" disabled={!total || index === 0}>
          <IconChevronLeft size={18} />
        </button>

        <div className="study-slot">
          <AnimatePresence mode="wait" initial={false} custom={leaving}>
            {card ? (
              <Flashcard
                key={card.id}
                card={{ ...card, status: progress[card.id] }}
                flipped={flipped}
                onFlip={() => setFlipped((f) => !f)}
                subject={subject}
                locked={locked}
                guest={guest}
                onUnlock={onUnlock}
                onSwipe={onMark}
              />
            ) : (
              <motion.div key="empty" className="panel" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <Empty title="No cards match this filter" compact>
                  Try another filter, or go back and pick a different topic.
                </Empty>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button className="icon-btn study-arrow" onClick={onNext} aria-label="Next card" disabled={!total || index >= total - 1}>
          <IconChevronRight size={18} />
        </button>
      </div>

      <div className="study-actions">
        <button className="btn mark is-learning" onClick={() => onMark('learning')} disabled={!total}>
          Still learning
        </button>
        <button className="btn mark is-known" onClick={() => onMark('known')} disabled={!total}>
          I know this
        </button>
      </div>

      <p className="study-hint keys meta-row">
        <span><kbd>Space</kbd> flip</span>
        <span><kbd>←</kbd> <kbd>→</kbd> move</span>
        <span><kbd>K</kbd> know</span>
        <span><kbd>J</kbd> learning</span>
      </p>
      <p className="study-hint touch">Tap to flip. Swipe right if you know it, left if you&apos;re still learning.</p>
    </section>
  )
}
