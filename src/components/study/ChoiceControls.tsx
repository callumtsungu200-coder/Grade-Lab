import { BOARDS } from '../../catalogue/boards'
import { boardsFor } from '../../catalogue/prefs'
import type { AnyBoardId, Offering, StudySubject, Tier } from '../../catalogue/types'

export interface ChoiceControlsProps {
  subject: StudySubject
  /** Specification code of the chosen offering, or null if no board is chosen yet. */
  code: string | null
  tier?: Tier
  onCode: (code: string) => void
  onTier: (tier: Tier | undefined) => void
}

function offeringLabel(o: Offering): string {
  return o.variant ? `${o.variant} (${o.code})` : `${o.title} (${o.code})`
}

/** Board, qualification (where a board has more than one) and tier for one
    subject. Only the boards that really offer the subject are shown. */
export default function ChoiceControls({ subject, code, tier, onCode, onTier }: ChoiceControlsProps) {
  const boards = boardsFor(subject)
  const chosen = subject.offerings.find((o) => o.code === code) ?? null
  const sameBoard = chosen ? subject.offerings.filter((o) => o.board === chosen.board) : []
  const pickBoard = (b: AnyBoardId) => {
    if (chosen?.board === b) return
    const first = subject.offerings.find((o) => o.board === b)
    if (first) onCode(first.code)
  }
  const name = subject.name

  return (
    <div className="choice">
      <div className="seg choice-seg" role="radiogroup" aria-label={`Exam board for ${name}`}>
        {boards.map((b) => (
          <button
            key={b}
            type="button"
            role="radio"
            aria-checked={chosen?.board === b}
            className={'seg-item' + (chosen?.board === b ? ' active' : '')}
            onClick={() => pickBoard(b)}
          >
            {BOARDS[b].short}
          </button>
        ))}
      </div>

      {sameBoard.length > 1 && chosen && (
        <label className="choice-field">
          <span className="sr-only">Qualification for {name}</span>
          <select className="input choice-select" value={chosen.code} onChange={(e) => onCode(e.target.value)}>
            {sameBoard.map((o) => (
              <option key={o.code} value={o.code}>
                {offeringLabel(o)}
              </option>
            ))}
          </select>
        </label>
      )}

      {chosen?.tiered && (
        <div className="seg choice-seg" role="radiogroup" aria-label={`Tier for ${name}`}>
          {(
            [
              ['foundation', 'Foundation'],
              ['higher', 'Higher'],
              [undefined, 'Not sure'],
            ] as [Tier | undefined, string][]
          ).map(([t, label]) => (
            <button
              key={label}
              type="button"
              role="radio"
              aria-checked={tier === t}
              className={'seg-item' + (tier === t ? ' active' : '')}
              onClick={() => onTier(t)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
