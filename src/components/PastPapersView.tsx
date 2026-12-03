import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import Empty from './Empty'
import { IconExam, IconPlus } from './icons'
import type { Subject } from './Sidebar'
import { fetchBuiltIn, fetchPapers, addPaper, deletePaper } from '../pastPapers'
import type { PastPaper, Tier } from '../pastPapers'
import PaperViewer from './PaperViewer'
import type { PaperDoc } from './PaperViewer'

interface Props {
  subject: Subject
  /** owner account — shows the post / remove controls */
  canPost: boolean
}

const SERIES = ['June', 'November', 'January', 'Specimen', 'Sample']
const TIERS: { v: Tier; label: string }[] = [
  { v: '', label: 'No tier' },
  { v: 'F', label: 'Foundation' },
  { v: 'H', label: 'Higher' },
]

const tierLabel = (t: Tier) => (t === 'H' ? 'Higher' : t === 'F' ? 'Foundation' : '')

export default function PastPapersView({ subject, canPost }: Props) {
  const board = (subject.spec || '').split(' ')[0]

  const [papers, setPapers] = useState<PastPaper[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tier, setTier] = useState<'all' | Tier>('all')
  const [adding, setAdding] = useState(false)
  const [saving, setSaving] = useState(false)
  const [viewer, setViewer] = useState<{ paper: PastPaper; kind: PaperDoc } | null>(null)
  const [form, setForm] = useState({
    year: String(new Date().getFullYear() - 1),
    series: 'June',
    paper: 'Paper 1',
    tier: '' as Tier,
    qp_url: '',
    ms_url: '',
    notes: '',
  })

  useEffect(() => {
    let alive = true
    setLoading(true)
    setPapers([])
    // The built-in papers are on hand straight away, so a slow or missing
    // connection never holds them back; anything the owner has posted joins
    // them when the server answers.
    fetchBuiltIn(subject.id).then((list) => {
      if (!alive || list.length === 0) return
      setPapers((current) => (current.length ? current : list))
      setLoading(false)
    })
    fetchPapers(subject.id).then((r) => {
      if (!alive) return
      setPapers(r.data)
      setError(r.error)
      setLoading(false)
    })
    return () => {
      alive = false
    }
  }, [subject.id])

  const hasTiers = papers.some((p) => p.tier)
  const hasInserts = papers.some((p) => p.insert_url)
  const visible = useMemo(
    () => papers.filter((p) => tier === 'all' || (p.tier || '') === tier),
    [papers, tier],
  )
  const byYear = useMemo(() => {
    const m = new Map<number, PastPaper[]>()
    visible.forEach((p) => {
      if (!m.has(p.year)) m.set(p.year, [])
      m.get(p.year)!.push(p)
    })
    return [...m.entries()].sort((a, b) => b[0] - a[0])
  }, [visible])
  const deviceOnly = papers.filter((p) => p.local).length

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.qp_url.trim() && !form.ms_url.trim()) {
      setError('Add a link to the question paper or the mark scheme.')
      return
    }
    setSaving(true)
    const r = await addPaper({
      subject: subject.id,
      board,
      year: Number(form.year),
      series: form.series,
      paper: form.paper.trim() || 'Paper',
      tier: form.tier,
      qp_url: form.qp_url.trim(),
      ms_url: form.ms_url.trim(),
      notes: form.notes.trim(),
    })
    setSaving(false)
    setError(r.error)
    if (r.data) {
      setPapers((list) => [r.data!, ...list])
      setAdding(false)
      setForm((f) => ({ ...f, qp_url: '', ms_url: '', notes: '' }))
    }
  }

  const remove = async (p: PastPaper) => {
    if (!window.confirm(`Remove ${p.paper} · ${p.series} ${p.year}?`)) return
    const r = await deletePaper(p)
    if (r.error) setError(r.error)
    else setPapers((list) => list.filter((x) => x.id !== p.id))
  }

  return (
    <div className="papers" data-subj={subject.id}>
      <div className="page-head">
        <div>
          <h2 className="page-title">Past papers</h2>
          <p className="page-sub">
            Official {board} question papers{hasInserts ? ', inserts' : ''} and mark schemes, opened straight from the
            exam board.
          </p>
        </div>
        {canPost && (
          <button type="button" className="btn" onClick={() => setAdding((a) => !a)}>
            {adding ? 'Cancel' : <><IconPlus size={14} /> Add paper</>}
          </button>
        )}
      </div>

      {canPost && adding && (
        <form className="panel papers-form" onSubmit={submit}>
          <div className="papers-form-grid">
            <label className="pp-field">
              <span className="eyebrow">Year</span>
              <input className="input" type="number" min="2010" max="2100" value={form.year} onChange={set('year')} required />
            </label>
            <label className="pp-field">
              <span className="eyebrow">Series</span>
              <select className="input" value={form.series} onChange={set('series')}>
                {SERIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="pp-field">
              <span className="eyebrow">Paper</span>
              <input className="input" value={form.paper} onChange={set('paper')} placeholder="Paper 1" required />
            </label>
            <label className="pp-field">
              <span className="eyebrow">Tier</span>
              <select className="input" value={form.tier} onChange={set('tier')}>
                {TIERS.map((t) => (
                  <option key={t.v} value={t.v}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="pp-field pp-wide">
              <span className="eyebrow">Question paper link</span>
              <input className="input" type="url" value={form.qp_url} onChange={set('qp_url')} placeholder="https://…pdf" />
            </label>
            <label className="pp-field pp-wide">
              <span className="eyebrow">Mark scheme link</span>
              <input className="input" type="url" value={form.ms_url} onChange={set('ms_url')} placeholder="https://…pdf" />
            </label>
            <label className="pp-field pp-wide">
              <span className="eyebrow">Notes (optional)</span>
              <input className="input" value={form.notes} onChange={set('notes')} placeholder="e.g. Calculator paper" />
            </label>
          </div>
          <div className="papers-form-actions">
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? 'Posting…' : 'Post paper'}
            </button>
            <span className="papers-note">Link to the exam board’s own PDFs. Nothing is re-hosted.</span>
          </div>
        </form>
      )}

      {hasTiers && (
        <div className="chips" role="group" aria-label="Tier">
          {(['all', 'F', 'H'] as const).map((t) => (
            <button
              key={t}
              type="button"
              className={'chip' + (tier === t ? ' active' : '')}
              aria-pressed={tier === t}
              onClick={() => setTier(t)}
            >
              {t === 'all' ? 'All tiers' : tierLabel(t)}
            </button>
          ))}
        </div>
      )}

      {/* Raw storage errors are only useful to the owner; students just see the list. */}
      {error && canPost && <p className="papers-err">{error}</p>}
      {canPost && deviceOnly > 0 && (
        <p className="papers-note">
          {deviceOnly} {deviceOnly === 1 ? 'paper is' : 'papers are'} saved on this device only. Run{' '}
          <code>supabase-past-papers.sql</code> once to publish for everyone.
        </p>
      )}

      {loading ? (
        <p className="papers-loading" role="status">Loading papers…</p>
      ) : byYear.length === 0 ? (
        <div className="panel">
          <Empty title={`No past papers for ${subject.name} yet`}>
            {canPost ? 'Post the first one with “Add paper”.' : 'They will appear here as soon as they are added.'}
          </Empty>
        </div>
      ) : (
        <div className="papers-years">
          {byYear.map(([year, list]) => (
            <section key={year} className="papers-year" aria-label={String(year)}>
              <h3 className="papers-year-label">{year}</h3>
              <ul className="panel flush papers-list">
                {list.map((p) => (
                  <li key={p.id} className="paper-row">
                    <span className="paper-icon" aria-hidden="true">
                      <IconExam size={16} />
                    </span>
                    <div className="paper-main">
                      <span className="paper-name">{p.paper}</span>
                      <span className="paper-series">
                        {p.series} {p.year}
                      </span>
                      {p.tier && <span className="tag">{tierLabel(p.tier)}</span>}
                      {p.local && <span className="tag is-learning">This device</span>}
                      {p.notes && <span className="paper-notes">{p.notes}</span>}
                    </div>
                    <div className="paper-links">
                      {p.qp_url && (
                        <button type="button" className="btn" onClick={() => setViewer({ paper: p, kind: 'qp' })}>
                          Question paper
                        </button>
                      )}
                      {p.insert_url && (
                        <button type="button" className="btn" onClick={() => setViewer({ paper: p, kind: 'ins' })}>
                          Insert
                        </button>
                      )}
                      {p.ms_url && (
                        <button type="button" className="btn ghost" onClick={() => setViewer({ paper: p, kind: 'ms' })}>
                          Mark scheme
                        </button>
                      )}
                      {canPost && !p.seed && (
                        <button type="button" className="btn ghost danger" onClick={() => remove(p)}>
                          Remove
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {viewer && (
        <PaperViewer
          key={`${viewer.paper.id}:${viewer.kind}`}
          paper={viewer.paper}
          subjectName={subject.name}
          initial={viewer.kind}
          onClose={() => setViewer(null)}
        />
      )}
    </div>
  )
}
