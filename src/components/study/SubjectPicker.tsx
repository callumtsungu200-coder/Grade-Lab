import { useMemo, useState } from 'react'
import { CATALOGUE } from '../../catalogue/catalogue'
import { BOARDS } from '../../catalogue/boards'
import { boardsFor } from '../../catalogue/prefs'
import type { StudySubject, SubjectGroup } from '../../catalogue/types'

const GROUP_ORDER: SubjectGroup[] = [
  'Core',
  'Sciences',
  'Languages',
  'Humanities',
  'Classics',
  'Social sciences',
  'Technology',
  'Creative and practical',
]

export interface SubjectPickerProps {
  /** Ids currently picked. */
  selected: string[]
  onToggle: (id: string) => void
  /** Subjects to leave out (already on the student's list, in Settings). */
  exclude?: string[]
}

/** Every GCSE in the catalogue as toggle chips, grouped, with a search box. */
export default function SubjectPicker({ selected, onToggle, exclude = [] }: SubjectPickerProps) {
  const [query, setQuery] = useState('')
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase()
    const pool = CATALOGUE.filter((s) => !exclude.includes(s.id) && (!q || s.name.toLowerCase().includes(q)))
    return GROUP_ORDER.map((g) => ({ name: g, subjects: pool.filter((s) => s.group === g) })).filter((g) => g.subjects.length)
  }, [query, exclude])

  const boardsLabel = (s: StudySubject) => boardsFor(s).map((b) => BOARDS[b].short).join(', ')

  return (
    <div className="pick">
      <label className="pick-search">
        <span className="sr-only">Search subjects</span>
        <input
          className="input"
          type="search"
          placeholder="Search subjects"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <p className="sr-only" role="status">
        {query.trim() ? `${groups.reduce((n, g) => n + g.subjects.length, 0)} subjects shown` : ''}
      </p>
      {groups.length === 0 && <p className="pick-none">No GCSE subject matches “{query.trim()}”.</p>}
      {groups.map((g) => (
        <fieldset key={g.name} className="pick-group">
          <legend className="pick-legend">{g.name}</legend>
          {g.name === 'Sciences' && (
            <p className="pick-hint">
              Choose Combined Science (two GCSEs), or Biology, Chemistry and Physics for triple science. Picking one clears the other.
            </p>
          )}
          <div className="chips">
            {g.subjects.map((s) => {
              const on = selected.includes(s.id)
              return (
                <button
                  key={s.id}
                  type="button"
                  className={'chip' + (on ? ' active' : '')}
                  aria-pressed={on}
                  title={`Offered by ${boardsLabel(s)}`}
                  onClick={() => onToggle(s.id)}
                >
                  {s.name}
                </button>
              )
            })}
          </div>
        </fieldset>
      ))}
    </div>
  )
}
