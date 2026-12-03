import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { SubjectModel } from '../models'
import { LogoMark } from './Logo.jsx'
import { IconReturn, IconSearch } from './icons'
import { searchItems } from '../commandSearch'
import { overlayMotion, popoverMotion } from '../ui/motion'

export interface Command {
  id: string
  group: string
  label: string
  /** extra words to match on, not shown */
  keywords?: string
  /** quiet text on the right, e.g. the subject a topic belongs to */
  hint?: string
  icon?: ReactNode
  /** subject id, for the subject's colour and icon */
  subj?: string
  run: () => void
}

export interface CommandPaletteProps {
  commands: Command[]
  onClose: () => void
}

/** Most shown per group, so one large group (topics) can't bury the rest. */
const PER_GROUP = 8

/**
 * Search and jump: pages, subjects, study modes, topics and actions.
 * ↑ ↓ move, Enter runs, Esc closes.
 */
export default function CommandPalette({ commands, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Results in group order. With nothing typed, topics are left out:
  // there are hundreds, and they are only useful once you search.
  const groups = useMemo(() => {
    const pool = query.trim() ? commands : commands.filter((c) => c.group !== 'Topics')
    const order: string[] = []
    const byGroup = new Map<string, Command[]>()
    searchItems(pool, query).forEach((c) => {
      if (!byGroup.has(c.group)) {
        byGroup.set(c.group, [])
        order.push(c.group)
      }
      const arr = byGroup.get(c.group)!
      if (arr.length < PER_GROUP) arr.push(c)
    })
    // Keep groups in the order the commands list declares them.
    const declared = [...new Set(commands.map((c) => c.group))]
    return declared.filter((g) => byGroup.has(g)).map((g) => ({ group: g, items: byGroup.get(g)! }))
  }, [commands, query])

  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups])

  useEffect(() => setActive(0), [query])

  // Restore focus to whatever opened the palette.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    inputRef.current?.focus()
    return () => opener?.focus?.()
  }, [])

  // Keep the highlighted row in view.
  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [active, flat])

  const run = (c: Command | undefined) => {
    if (!c) return
    onClose()
    c.run()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => (flat.length ? (i + 1) % flat.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (flat.length ? (i - 1 + flat.length) % flat.length : 0))
    } else if (e.key === 'Home') {
      e.preventDefault()
      setActive(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      setActive(Math.max(0, flat.length - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      run(flat[active])
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'Tab') {
      e.preventDefault() // focus stays in the search box
    }
  }

  const activeId = flat[active] ? `cmd-${flat[active].id}` : undefined
  let index = -1

  return (
    <motion.div
      className="cmdk-overlay"
      onMouseDown={onClose}
      {...overlayMotion}
    >
      <motion.div
        className="cmdk"
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
        {...popoverMotion}
      >
        <div className="cmdk-input-row">
          <IconSearch size={16} />
          <input
            ref={inputRef}
            className="cmdk-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search subjects, topics and actions…"
            role="combobox"
            aria-expanded="true"
            aria-controls="cmdk-list"
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            autoComplete="off"
            spellCheck={false}
          />
          <kbd>Esc</kbd>
        </div>

        <div className="cmdk-list" id="cmdk-list" role="listbox" aria-label="Results" ref={listRef}>
          {flat.length === 0 ? (
            <p className="cmdk-empty">No results for “{query}”.</p>
          ) : (
            groups.map((g) => (
              <div key={g.group} role="group" aria-label={g.group}>
                <p className="cmdk-group">{g.group}</p>
                {g.items.map((c) => {
                  index++
                  const i = index
                  const isActive = i === active
                  return (
                    <div
                      key={c.id}
                      id={`cmd-${c.id}`}
                      role="option"
                      aria-selected={isActive}
                      data-active={isActive}
                      data-subj={c.subj}
                      className={'cmdk-item' + (isActive ? ' active' : '')}
                      onMouseMove={() => setActive(i)}
                      onClick={() => run(c)}
                    >
                      <span className="cmdk-item-icon" aria-hidden="true">
                        {c.icon ?? (c.subj ? <SubjectModel subject={c.subj} size={22} /> : null)}
                      </span>
                      <span className="cmdk-item-label">{c.label}</span>
                      {c.hint && <span className="cmdk-item-hint">{c.hint}</span>}
                      {isActive && (
                        <span className="cmdk-item-go" aria-hidden="true">
                          <IconReturn size={13} />
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            ))
          )}
        </div>

        <div className="cmdk-foot" aria-hidden="true">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> to move
          </span>
          <span>
            <kbd>↵</kbd> to open
          </span>
          <span>
            <kbd>Esc</kbd> to close
          </span>
          <span className="cmdk-brand">
            <LogoMark size={14} /> Grade Lab
          </span>
        </div>
      </motion.div>
    </motion.div>
  )
}
