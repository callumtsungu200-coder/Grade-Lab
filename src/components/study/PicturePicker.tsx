import Model from '../../models'
import { SUBJECTS } from '../../subjects.js'
import { FREE_PICTURES } from '../../gamification.js'

export interface PicturePickerProps {
  /** The picture in use: a model name, or null for the initial. */
  value: string | null
  /** First letter of the student's name, shown as the plain option. */
  initial: string
  /** Deck ids to list first (the student's own subjects). */
  first?: string[]
  onChange: (name: string | null) => void
}

const label = (id: string): string => (SUBJECTS as Record<string, { name?: string }>)[id]?.name ?? id

/** Free profile pictures: the student's initial, or any subject model. */
export default function PicturePicker({ value, initial, first = [], onChange }: PicturePickerProps) {
  const pictures = FREE_PICTURES as string[]
  const free = pictures.includes(value ?? '') ? value : null
  const order = [...pictures.filter((p) => first.includes(p)), ...pictures.filter((p) => !first.includes(p))]
  return (
    <div className="picpick" role="group" aria-label="Profile picture">
      <button type="button" className={'picpick-item is-initial' + (value === null ? ' active' : '')} aria-pressed={value === null} onClick={() => onChange(null)}>
        <span aria-hidden="true">{initial}</span>
        <span className="sr-only">Your initial</span>
      </button>
      {order.map((p) => (
        <button key={p} type="button" className={'picpick-item' + (free === p ? ' active' : '')} aria-pressed={free === p} onClick={() => onChange(p)}>
          <Model name={p} size={34} />
          <span className="sr-only">{label(p)}</span>
        </button>
      ))}
    </div>
  )
}
