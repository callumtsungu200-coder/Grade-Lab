/* Grade Lab's pictures: small models built with the kit in ./kit.

     <Model name="trophy" />            any model by name
     <SubjectModel subject="biology" /> the model for a subject

   A model is built once, the first time it is shown, and reused after that. */

import type { ReactNode } from 'react'
import { Kit, palette } from './kit'
import { SUBJECT_MODELS, type ModelDef } from './subjects'
import { OBJECT_MODELS } from './objects'
import { AVATAR_MODELS } from './avatars'

export { AVATAR_MODEL } from './avatars'

const MODELS: Record<string, ModelDef> = { ...OBJECT_MODELS, ...AVATAR_MODELS, ...SUBJECT_MODELS }

const built = new Map<string, { nodes: ReactNode[]; transform: string }>()

function build(name: string) {
  let model = built.get(name)
  if (!model) {
    const def = MODELS[name] ?? MODELS.books
    const pal = palette(def.hue)
    const kit = new Kit(pal)
    def.build(kit, pal)
    model = kit.finish(def.zoom)
    built.set(name, model)
  }
  return model
}

export const MODEL_NAMES = Object.keys(MODELS)

export default function Model({ name, size = 40, className = '' }: { name: string; size?: number; className?: string }) {
  const model = build(name)
  return (
    <svg className={'model' + (className ? ' ' + className : '')} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <g transform={model.transform}>{model.nodes}</g>
    </svg>
  )
}

/** The model for a subject; a subject without one of its own gets the stack of books. */
export function SubjectModel({ subject, size = 40, className = '' }: { subject: string; size?: number; className?: string }) {
  return <Model name={subject in SUBJECT_MODELS ? subject : 'books'} size={size} className={className} />
}
