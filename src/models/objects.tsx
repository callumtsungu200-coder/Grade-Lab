/* Models that are not subjects: the things the app talks about (a box of
   flashcards, a quiz, an exam paper) and the things it gives out (a streak,
   gems, a trophy, a badge). The brand's persimmon unless the object has a
   colour of its own. */

import type { V2 } from './kit'
import { arc, type ModelDef } from './subjects'

const PERSIMMON = '#d55530'
const GOLD = '#e0a31a'

/** A five-pointed star as a flat outline, for marking a face. */
function star(cx: number, cy: number, outer: number, inner: number): V2[] {
  return Array.from({ length: 10 }, (_, i) => {
    const a = ((-90 + i * 36) * Math.PI) / 180
    const r = i % 2 === 0 ? outer : inner
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as V2
  })
}

const SHIELD: V2[] = [[0, 6.6], [5.6, 6.6], [5.6, 3.4], [4.6, 1.6], [2.8, 0.2], [1, 1.6], [0, 3.4]]

export const OBJECT_MODELS: Record<string, ModelDef> = {
  /* A stack of three books: the stand-in for a subject with no model yet. */
  books: {
    hue: PERSIMMON,
    build(k, p) {
      k.box(0, 0, 0, 7, 9, 0.35, 'deep')
      k.box(0.3, 0.3, 0.35, 6.35, 8.35, 1.2, 'paper')
      k.box(0, 0, 1.55, 7, 9, 0.35, 'deep')
      k.box(0.7, 0.9, 1.9, 5.8, 7.4, 0.3)
      k.box(0.95, 1.15, 2.2, 5.25, 6.85, 1.05, 'paper')
      k.box(0.7, 0.9, 3.25, 5.8, 7.4, 0.3)
      k.box(1.5, 1.9, 3.55, 4.4, 5.6, 0.3, 'soft')
      k.box(1.75, 2.15, 3.85, 3.85, 5.05, 0.9, 'paper')
      k.box(1.5, 1.9, 4.75, 4.4, 5.6, 0.3, 'soft')
      k.onTop([1.5, 1.9, 5.05], (d) => d.rect(0.9, 1.1, 2.4, 0.5, p.main.left, 0.2))
    },
  },

  /* Flashcards: an index box with the cards standing in it. */
  cards: {
    hue: PERSIMMON,
    build(k, p) {
      k.box(0, 0, 0, 7.4, 5, 3.2)
      k.onTop([0, 0, 3.2], (d) => d.rect(0.5, 0.5, 6.4, 4, p.deep.right, 0.2))
      k.box(0.9, 1.1, 2.4, 5, 0.22, 2.3, 'paper')
      k.box(0.9, 2.2, 2.4, 5, 0.22, 2.9, 'soft')
      k.box(0.9, 3.3, 2.4, 5, 0.22, 3.7, 'paper')
      k.onLeft([0.9, 3.52, 6.1], (d) => {
        d.rect(0.6, 0.7, 2.4, 0.5, p.main.left, 0.2)
        d.rect(0.6, 1.8, 3.6, 0.38, p.steel.left, 0.18)
      })
    },
  },

  /* A quiz: the question on one face, the tick on the other. */
  quiz: {
    hue: PERSIMMON,
    build(k, p) {
      k.box(0, 0, 0, 6.4, 6.4, 6.4)
      k.onLeft([0, 6.4, 6.4], (d) => d.text('?', 3.2, 5, 5.4, p.paper.top))
      k.onRight([6.4, 6.4, 6.4], (d) => d.line([[1.5, 3.4], [2.7, 4.6], [4.9, 1.9]], p.spark.left, 0.8))
    },
  },

  /* An exam paper on a clipboard, marked. */
  exam: {
    hue: PERSIMMON,
    build(k, p) {
      k.box(0, 0, 0, 6.8, 0.6, 9.2, 'deep')
      k.box(0.55, 0.6, 0.6, 5.7, 0.14, 7.6, 'paper')
      k.onLeft([0.55, 0.74, 8.2], (d) => {
        d.rect(0.6, 1.5, 2.8, 0.46, p.main.left, 0.2)
        for (const y of [2.7, 3.7, 4.7]) d.rect(0.6, y, y === 4.7 ? 3 : 4.4, 0.36, p.steel.left, 0.18)
        d.circle(4.25, 6.1, 0.95, p.spark.left)
        d.line([[3.8, 6.1], [4.15, 6.45], [4.75, 5.75]], p.ink.left, 0.26)
      })
      k.box(2.1, 0.6, 8.3, 2.6, 0.45, 1.2, 'steel')
    },
  },

  /* Cards that are due: an hourglass, most of the sand through. */
  due: {
    hue: PERSIMMON,
    build(k, p) {
      k.turn(0, 0, 0, 2.5, 0.6, 'ink')
      k.turn(0, 0, 0.6, 2.05, 1.5, 'main', 1.35)
      k.turn(0, 0, 2.1, 1.35, 1.7, 'glass', 0.3)
      k.turn(0, 0, 3.8, 0.3, 3, 'glass', 2.05)
      k.disc(0, 0, 6.8, 2.05, p.glass.right)
      k.disc(0, 0, 6.8, 1.2, p.main.top)
      k.turn(0, 0, 6.8, 2.5, 0.6, 'ink')
    },
  },

  /* A streak: a flame with its bright heart. */
  flame: {
    hue: '#f2762e',
    build(k) {
      k.lathe(0, 0, [[0.9, 0], [2.3, 1.3], [2.2, 2.9], [1.2, 4.7], [0, 6.6]], 6)
      k.lathe(0.75, 0.75, [[0.5, 0.15], [1.15, 1], [1, 2], [0, 3.5]], 6, 'spark')
    },
  },

  /* A gem, cut with a flat table. */
  gem: {
    hue: '#6f9fc0',
    build(k) {
      k.lathe(0, 0, [[0, 0], [2.9, 3.1], [1.8, 4.3]], 6)
    },
  },

  /* A trophy cup. */
  trophy: {
    hue: GOLD,
    build(k, p) {
      k.box(-1.9, -1.9, 0, 3.8, 3.8, 1, 'ink')
      k.turn(0, 0, 1, 0.5, 1.6)
      for (const s of [-1, 1]) {
        k.rod([[s * 2, -s * 2, 5.7], [s * 3.5, -s * 3.5, 5.4], [s * 3.6, -s * 3.6, 4.2], [s * 1.7, -s * 1.7, 3.3]], p.main.right, 0.5)
      }
      k.turn(0, 0, 2.6, 1.1, 3.6, 'main', 2.8)
      k.disc(0, 0, 6.2, 2.35, p.main.right)
    },
  },

  /* A badge that has been earned. */
  badge: {
    hue: GOLD,
    build(k, p) {
      k.extrudeY(SHIELD, 1.2, 1.2)
      k.onLeft([0, 1.2, 6.6], (d) => d.poly(star(2.8, 3.1, 1.7, 0.72), p.paper.top))
    },
  },

  /* A badge still to earn. */
  'badge-locked': {
    hue: '#a3abb3',
    build(k, p) {
      k.extrudeY(SHIELD, 1.2, 1.2)
      k.onLeft([0, 1.2, 6.6], (d) => {
        d.circle(2.8, 2.7, 0.8, p.ink.left)
        d.rect(2.42, 2.9, 0.76, 1.7, p.ink.left, 0.2)
      })
    },
  },

  /* A padlock. */
  lock: {
    hue: '#88919a',
    build(k, p) {
      k.box(0, 0, 0, 5.6, 2.6, 4.2)
      k.extrudeY(
        [
          [0.9, 4.2], [0.9, 6.2], ...arc(2.8, 6.2, 1.9, 180, 0).slice(1, -1), [4.7, 6.2], [4.7, 4.2],
          [3.8, 4.2], [3.8, 6.2], ...arc(2.8, 6.2, 1, 0, 180).slice(1, -1), [1.8, 6.2], [1.8, 4.2],
        ],
        1.75,
        0.9,
        'steel',
      )
      k.onLeft([0, 2.6, 4.2], (d) => {
        d.circle(2.8, 1.7, 0.62, p.ink.left)
        d.rect(2.5, 1.8, 0.6, 1.3, p.ink.left, 0.2)
      })
    },
  },
}
