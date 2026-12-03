import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Meter } from '../ui/progress'
import { SubjectModel } from '../models'
import Dither from '../ui/Dither'
import { overlayMotion, sheetMotion } from '../ui/motion'
import Empty from './Empty'
import { IconCheck, IconChevronDown, IconClose, IconLock, IconPlus, IconTrash } from './icons'

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.03, delayChildren: 0.02 } },
}
const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 32 } },
}

// A subtopic chooser that matches the rest of the form (the native <select>
// popup cannot be styled).
function Dropdown({ options, value, onChange }) {
  const [open, setOpen] = useState(false)
  const current = options.find((o) => o.code === value)
  return (
    <div className="dd">
      <button type="button" className="input dd-btn" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="dd-current">{current ? current.name : 'Choose a subtopic'}</span>
        <IconChevronDown size={16} className={'dd-caret' + (open ? ' up' : '')} />
      </button>
      {open && (
        <>
          <div className="dd-backdrop" onClick={() => setOpen(false)} />
          <div className="dd-menu" role="listbox">
            {options.map((o) => (
              <button
                type="button"
                key={o.code}
                role="option"
                aria-selected={o.code === value}
                className={'dd-opt' + (o.code === value ? ' active' : '')}
                onClick={() => { onChange(o.code); setOpen(false) }}
              >
                {o.name}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

// Dialog for writing a card of your own and filing it under a subtopic.
function AddCardModal({ topics, onAdd, onClose }) {
  const [q, setQ] = useState('')
  const [a, setA] = useState('')
  const [code, setCode] = useState(topics[0]?.code || '')

  const submit = (e) => {
    e.preventDefault()
    const t = topics.find((x) => x.code === code)
    onAdd(q, a, code, t ? t.name : 'My flashcards')
    onClose()
  }

  return (
    <motion.div className="modal-overlay" onClick={onClose} {...overlayMotion}>
      <motion.div className="modal-card addcard" role="dialog" aria-modal="true" aria-label="Add a flashcard" onClick={(e) => e.stopPropagation()} {...sheetMotion}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close"><IconClose size={18} /></button>
        <h2 className="modal-title">Add a flashcard</h2>
        <p className="modal-text">Only you can see the cards you add.</p>
        <form onSubmit={submit} className="addcard-form">
          <div className="addcard-field">
            <span className="eyebrow">Subtopic</span>
            <Dropdown options={topics} value={code} onChange={setCode} />
          </div>
          <label className="addcard-field">
            <span className="eyebrow">Front</span>
            <input className="input" placeholder="The question" value={q} onChange={(e) => setQ(e.target.value)} required autoFocus />
          </label>
          <label className="addcard-field">
            <span className="eyebrow">Back</span>
            <input className="input" placeholder="The answer" value={a} onChange={(e) => setA(e.target.value)} required />
          </label>
          <button type="submit" className="btn big primary">Add card</button>
        </form>
      </motion.div>
    </motion.div>
  )
}

// freeState: null (full access / not applicable) | 'unlocked' | 'locked' | 'preview' (guest: first card only)
function TopicCard({ subject, topic, progress, visibleByTier, onStudyTopic, freeState = null }) {
  const cards = topic.cards
    .map((c) => ({ id: topic.code + '|' + c[0], tier: c[2] || '' }))
    .filter(visibleByTier)
  const total = cards.length
  const onlyCode = subject.onlyCode
  const isTripleOnly =
    onlyCode &&
    onlyCode !== 'NA' &&
    topic.cards.length > 0 &&
    topic.cards.every((c) => (c[2] || '').includes(onlyCode))
  let known = 0
  let learning = 0
  cards.forEach((c) => {
    if (progress[c.id] === 'known') known++
    else if (progress[c.id] === 'learning') learning++
  })
  const done = total > 0 && known === total
  const started = known + learning > 0

  return (
    <motion.button
      type="button"
      className={'topic-card' + (done ? ' is-done' : '')}
      variants={item}
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.985 }}
      onClick={() => onStudyTopic(topic.code)}
    >
      <span className="tc-top">
        <span className="tc-code">{topic.code}</span>
        {freeState === 'unlocked' && <span className="tc-free">Free set</span>}
        {freeState === 'preview' && <span className="tc-free">1 free card</span>}
        {freeState === 'locked' && (
          <span className="tc-lock" role="img" aria-label="Needs full access" title="Needs full access">
            <IconLock size={14} />
          </span>
        )}
        {done && (
          <span className="tc-done" role="img" aria-label="All known" title="All known">
            <IconCheck size={12} />
          </span>
        )}
      </span>
      <span className="tc-name">
        {topic.name}
        {isTripleOnly && <span className="tc-triple"> (Triple only)</span>}
      </span>
      <Meter known={known} learning={learning} total={total} />
      <span className="tc-meta">{started ? `${known} of ${total} known` : `${total} ${total === 1 ? 'card' : 'cards'}`}</span>
    </motion.button>
  )
}

export default function TopicsView({
  subject,
  progress,
  visibleByTier,
  onStudyTopic,
  onStudyAll,
  topicFreeState, // (code) => null | 'unlocked' | 'locked'
  dueCount = 0,
  onReviewDue,
  custom = [],
  onAddCustom,
  onRemoveCustom,
  mineOnly,
  setMineOnly,
}) {
  const grouped = subject.topics.some((t) => t.group)
  const [adding, setAdding] = useState(false)
  // "My cards" panel. Starts open in mine-only mode, so the switch back to
  // all topics is always in view.
  const [myOpen, setMyOpen] = useState(!!mineOnly)

  // Build ordered list of groups (preserving first-appearance order).
  const groups = []
  let byGroup
  if (grouped) {
    const map = new Map()
    subject.topics.forEach((t) => {
      const g = t.group || 'Other'
      if (!map.has(g)) {
        map.set(g, [])
        groups.push(g)
      }
      map.get(g).push(t)
    })
    byGroup = map
  }

  // Group the user's own cards by the subtopic they were filed under.
  const customGroups = []
  if (mineOnly) {
    const map = new Map()
    custom.forEach((c) => {
      const key = c.code || 'MINE'
      if (!map.has(key)) {
        map.set(key, { code: key, name: c.topicName || 'My flashcards', cards: [] })
        customGroups.push(map.get(key))
      }
      map.get(key).cards.push(c)
    })
  }

  // Whole-subject progress (built-in cards the tier filters show).
  let total = 0
  let known = 0
  let learning = 0
  subject.topics.forEach((t) => {
    t.cards.forEach((c) => {
      const card = { id: t.code + '|' + c[0], tier: c[2] || '' }
      if (!visibleByTier(card)) return
      total++
      if (progress[card.id] === 'known') known++
      else if (progress[card.id] === 'learning') learning++
    })
  })
  const pct = total ? Math.round((known / total) * 100) : 0

  // "12 of 85 known" for one group's topics.
  const groupProgress = (topics) => {
    let n = 0
    let k = 0
    topics.forEach((t) => {
      t.cards.forEach((c) => {
        const card = { id: t.code + '|' + c[0], tier: c[2] || '' }
        if (!visibleByTier(card)) return
        n++
        if (progress[card.id] === 'known') k++
      })
    })
    return `${topics.length} ${topics.length === 1 ? 'topic' : 'topics'} · ${k} of ${n} known`
  }

  const freeStateOf = (code) => (topicFreeState ? topicFreeState(code) : null)

  return (
    <section className="topics" data-subj={subject.id}>
      {/* How far along this subject is, and the ways in. */}
      <div className="topics-overview brandfill">
        <Dither />
        <SubjectModel subject={subject.id} size={132} className="topics-overview-model" />
        <div className="topics-summary">
          <p className="figure">{pct}% <span>known</span></p>
          <ul className="topics-legend">
            <li><i className="dot known" />{known.toLocaleString()} known</li>
            <li><i className="dot learning" />{learning.toLocaleString()} learning</li>
            <li><i className="dot unseen" />{(total - known - learning).toLocaleString()} not seen</li>
          </ul>
        </div>
        <Meter known={known} learning={learning} total={total} />
        <div className="topics-actions">
          {(!mineOnly || custom.length > 0) && (
            <button type="button" className="btn primary" onClick={onStudyAll}>
              {mineOnly ? 'Study all my cards' : 'Study all topics'}
            </button>
          )}
          {dueCount > 0 && !mineOnly && (
            <button type="button" className="btn" onClick={onReviewDue}>
              Review {dueCount} due
            </button>
          )}
          <span className="topics-actions-gap" />
          <button type="button" className="btn ghost" onClick={() => setMyOpen((o) => !o)} aria-expanded={myOpen}>
            My cards
            {custom.length > 0 && <span className="mycards-count">{custom.length}</span>}
          </button>
          <button type="button" className="btn ghost" onClick={() => setAdding(true)}>
            <IconPlus size={14} /> Add card
          </button>
        </div>
      </div>

      {/* Cards the student wrote, opened from the "My cards" button. */}
      {myOpen && (
        <div className="panel mycards">
          <label className="check">
            <input type="checkbox" checked={mineOnly} onChange={(e) => setMineOnly(e.target.checked)} />
            <span>Only show my cards</span>
          </label>
          {custom.length === 0 ? (
            <p className="mycards-empty">
              Use <strong>Add card</strong> to write flashcards of your own. Only you can see them, and the built-in
              cards stay as they are.
            </p>
          ) : (
            <ul className="rows mycards-list">
              {custom.map((c) => (
                <li className="mycard" key={c.id}>
                  <div className="mycard-text">
                    <span className="mycard-q">{c.q}</span>
                    <span className="mycard-a">{c.a}</span>
                    {c.topicName && <span className="mycard-topic">{c.topicName}</span>}
                  </div>
                  <button type="button" className="icon-btn mycard-del" onClick={() => onRemoveCustom(c.id)} title="Delete this card" aria-label="Delete this card">
                    <IconTrash size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {mineOnly ? (
        custom.length === 0 ? (
          <div className="panel">
            <Empty
              compact
              title="No cards of your own yet"
              action={<button type="button" className="btn" onClick={() => setAdding(true)}><IconPlus size={14} /> Add card</button>}
            >
              Write a question and its answer, file it under a subtopic, and it joins your deck.
            </Empty>
          </div>
        ) : (
          <motion.div className="topic-grid" variants={container} initial="hidden" animate="show">
            {customGroups.map((g) => (
              <motion.button
                type="button"
                key={g.code}
                className="topic-card"
                variants={item}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.985 }}
                onClick={() => onStudyTopic(g.code)}
              >
                <span className="tc-top"><span className="tc-code">Mine</span></span>
                <span className="tc-name">{g.name}</span>
                <span className="tc-meta">{g.cards.length} of your {g.cards.length === 1 ? 'card' : 'cards'}</span>
              </motion.button>
            ))}
          </motion.div>
        )
      ) : grouped ? (
        <motion.div className="topic-groups" variants={container} initial="hidden" animate="show" key={subject.id}>
          {groups.map((g) => (
            <div className="topic-group" key={g}>
              <motion.div className="group-head" variants={item}>
                <h2 className="group-title">{g}</h2>
                <span className="group-meta">{groupProgress(byGroup.get(g))}</span>
              </motion.div>
              <div className="topic-grid">
                {byGroup.get(g).map((topic) => (
                  <TopicCard
                    key={topic.code}
                    subject={subject}
                    topic={topic}
                    progress={progress}
                    visibleByTier={visibleByTier}
                    onStudyTopic={onStudyTopic}
                    freeState={freeStateOf(topic.code)}
                  />
                ))}
              </div>
            </div>
          ))}
        </motion.div>
      ) : (
        <motion.div className="topic-grid" variants={container} initial="hidden" animate="show" key={subject.id}>
          {subject.topics.map((topic) => (
            <TopicCard
              key={topic.code}
              subject={subject}
              topic={topic}
              progress={progress}
              visibleByTier={visibleByTier}
              onStudyTopic={onStudyTopic}
              freeState={freeStateOf(topic.code)}
            />
          ))}
        </motion.div>
      )}

      <AnimatePresence>
        {adding && <AddCardModal topics={subject.topics} onAdd={onAddCustom} onClose={() => setAdding(false)} />}
      </AnimatePresence>
    </section>
  )
}
