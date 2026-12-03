/* One model for each subject. Every model is built in a single colour (the
   subject's own) with paper, ink and steel for the parts that are not, so a
   row of them reads as a set rather than a handful of stickers. */

import type { Kit, Palette, V2 } from './kit'

export interface ModelDef {
  /** the model's own colour */
  hue: string
  build: (k: Kit, p: Palette) => void
  /** make it a little smaller or larger in its frame, to balance the set */
  zoom?: number
}

/** Points round part of a circle, for arcs in a profile. Angles in degrees. */
export function arc(cx: number, cy: number, r: number, from: number, to: number, steps = 6): V2[] {
  const out: V2[] = []
  for (let i = 0; i <= steps; i++) {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)])
  }
  return out
}

export const SUBJECT_MODELS: Record<string, ModelDef> = {
  /* A calculator, standing. */
  maths: {
    hue: '#2f7de1',
    build(k, p) {
      k.box(0, 0, 0, 7, 2, 9.6)
      k.onLeft([0, 2, 9.6], (d) => {
        d.rect(0.9, 0.9, 5.2, 2.3, p.paper.top, 0.3)
        d.rect(3.5, 1.6, 2, 0.9, p.ink.left, 0.2)
        for (let row = 0; row < 3; row++) {
          for (let col = 0; col < 3; col++) {
            const last = row === 2 && col === 2
            d.rect(0.9 + col * 1.9, 4.1 + row * 1.75, 1.4, 1.15, last ? p.spark.left : p.main.top, 0.25)
          }
        }
      })
    },
  },

  /* A microscope, seen from the side. */
  biology: {
    hue: '#2fa35a',
    build(k, p) {
      k.box(0, 0, 0, 7.2, 4, 0.9, 'deep')
      // the arm: a curve from the back of the foot up and over
      k.extrudeY(
        [
          [5.3, 0.9], [6.9, 0.9], [7.1, 3.8], [6.5, 6.5], [5.0, 8.1], [3.3, 8.4],
          [3.3, 7.0], [4.5, 6.8], [5.3, 5.8], [5.7, 3.8],
        ],
        2.8,
        1.6,
      )
      k.box(1.1, 0.9, 2.9, 3.9, 2.2, 0.4, 'paper')
      k.turn(2.9, 2, 3.7, 0.5, 0.8, 'ink')
      k.turn(2.9, 2, 4.5, 0.85, 4.4, 'paper')
      k.turn(2.9, 2, 8.9, 0.6, 1, 'ink')
    },
  },

  /* A conical flask, part full. */
  chemistry: {
    hue: '#12a594',
    build(k, p) {
      k.turn(0, 0, 0, 3.5, 2.8, 'main', 2.45)
      k.turn(0, 0, 2.8, 2.45, 3.3, 'glass', 0.95)
      k.turn(0, 0, 6.1, 0.95, 2.2, 'glass')
      k.turn(0, 0, 8.3, 1.3, 0.4, 'glass')
      k.disc(0, 0, 8.7, 0.8, p.glass.right)
    },
  },

  /* A horseshoe magnet, lying flat. */
  physics: {
    hue: '#7c5cf0',
    build(k) {
      const outer: V2[] = [[0, 7.6], [0, 3.3], ...arc(3.3, 3.3, 3.3, 180, 360).slice(1, -1), [6.6, 3.3], [6.6, 7.6]]
      const inner: V2[] = [[4.6, 7.6], [4.6, 3.3], ...arc(3.3, 3.3, 1.3, 360, 180).slice(1, -1), [2, 3.3], [2, 7.6]]
      k.extrudeZ([...outer, ...inner], 1.9, 1.9)
      k.box(0, 5.8, 0, 2, 1.8, 1.9, 'paper')
      k.box(4.6, 5.8, 0, 2, 1.8, 1.9, 'paper')
    },
  },

  /* A laptop, open. */
  'computer-science': {
    hue: '#e8742c',
    build(k, p) {
      k.box(0, 0, 0, 8.6, 6, 0.5)
      k.onTop([0, 0, 0.5], (d) => {
        d.rect(0.8, 1.3, 7, 2.5, p.main.right, 0.25)
        d.rect(3.2, 4.4, 2.2, 1, p.main.right, 0.25)
      })
      k.box(0, 0, 0.5, 8.6, 0.5, 5.6)
      k.onLeft([0, 0.5, 6.1], (d) => {
        d.rect(0.5, 0.5, 7.6, 4.5, p.ink.left, 0.3)
        d.line([[1.4, 1.6], [2.2, 2.3], [1.4, 3]], p.spark.left, 0.36)
        d.rect(3, 2.75, 1.8, 0.4, p.paper.top, 0.2)
        d.rect(1.3, 3.8, 3.4, 0.4, p.main.top, 0.2)
      })
    },
  },

  /* A clapperboard, with the stick raised. */
  'media-studies': {
    hue: '#e0457b',
    build(k, p) {
      const stripes = (d: import('./kit').Decal, length: number, depth: number) => {
        for (let x = 0.7; x < length - 0.6; x += 2) d.poly([[x, 0], [x + 0.95, 0], [x + 0.95 + 0.55, depth], [x + 0.55, depth]], p.paper.top)
      }
      k.box(0, 0, 0, 1.3, 8.4, 5.4)
      k.onRight([1.3, 8.4, 5.4], (d) => {
        d.rect(0.9, 1.2, 6.6, 0.5, p.paper.top, 0.2)
        d.rect(0.9, 2.5, 4.4, 0.5, p.main.top, 0.2)
        d.rect(0.9, 3.8, 2.6, 0.5, p.main.top, 0.2)
      })
      k.box(0, 0, 5.4, 1.3, 8.4, 1.1, 'ink')
      k.onRight([1.3, 8.4, 6.5], (d) => stripes(d, 8.4, 1.1))
      // the upper stick, hinged at the far end
      const a = (16 * Math.PI) / 180
      const along: V2 = [Math.cos(a), Math.sin(a)]
      const across: V2 = [-Math.sin(a), Math.cos(a)]
      const hinge: V2 = [0, 6.7]
      const far: V2 = [hinge[0] + along[0] * 8.4, hinge[1] + along[1] * 8.4]
      const farTop: V2 = [far[0] + across[0] * 1.1, far[1] + across[1] * 1.1]
      const hingeTop: V2 = [hinge[0] + across[0] * 1.1, hinge[1] + across[1] * 1.1]
      k.extrudeX([hinge, far, farTop, hingeTop], 1.3, 1.3, 'ink')
      k.plane([1.3, farTop[0], farTop[1]], [0, -along[0], -along[1]], [0, -across[0], -across[1]], (d) => stripes(d, 8.4, 1.1))
    },
  },

  /* A classical column. */
  history: {
    hue: '#b8863b',
    build(k, p) {
      k.box(0, 0, 0, 5.8, 5.8, 0.8)
      k.box(0.6, 0.6, 0.8, 4.6, 4.6, 0.55)
      k.turn(2.9, 2.9, 1.35, 1.6, 6)
      // fluting
      for (const deg of [-8, 22, 68, 98]) {
        const t = (deg * Math.PI) / 180
        const x = 2.9 + 1.6 * Math.cos(t)
        const y = 2.9 + 1.6 * Math.sin(t)
        k.rod([[x, y, 1.6], [x, y, 7.1]], deg < 45 ? p.deep.right : p.main.right, 0.16)
      }
      k.box(0.6, 0.6, 7.35, 4.6, 4.6, 0.55)
      k.box(0, 0, 7.9, 5.8, 5.8, 0.8)
    },
  },

  /* Two books, stacked. */
  'english-literature': {
    hue: '#d94848',
    build(k, p) {
      k.box(0, 0, 0, 7, 9, 0.35)
      k.box(0.3, 0.3, 0.35, 6.35, 8.35, 1.35, 'paper')
      k.box(0, 0, 1.7, 7, 9, 0.35)
      k.box(1.1, 1.3, 2.05, 5.2, 6.6, 0.3, 'deep')
      k.box(1.35, 1.55, 2.35, 4.65, 6.05, 1.05, 'paper')
      k.box(1.1, 1.3, 3.4, 5.2, 6.6, 0.3, 'deep')
      k.onTop([1.1, 1.3, 3.7], (d) => {
        d.rect(1, 1.2, 3.2, 0.55, p.soft.top, 0.2)
        d.rect(1, 2.3, 2, 0.45, p.main.left, 0.2)
      })
    },
  },

  /* A pencil, sharpened and standing on its rubber. */
  'english-language': {
    hue: '#1597bb',
    build(k) {
      const hex = (r: number): V2[] => arc(0, 0, r, 30, 330, 5)
      k.turn(0, 0, 0, 1.5, 1, 'soft')
      k.turn(0, 0, 1, 1.62, 0.8, 'steel')
      k.extrudeZ(hex(1.6), 7.4, 5.6)
      const rim = hex(1.6).map(([x, y]) => [x, y, 7.4] as [number, number, number])
      const tip: [number, number, number] = [0, 0, 10.4]
      k.spike(rim, tip, 'paper')
      k.spike(rim.map(([x, y, z]) => [x * 0.3, y * 0.3, z + (tip[2] - z) * 0.7] as [number, number, number]), tip, 'ink')
    },
  },

  /* A bar chart on the way up. */
  business: {
    hue: '#d9981e',
    build(k) {
      k.box(0, 0, 0, 8.6, 3.4, 0.5, 'paper')
      k.box(0.7, 0.7, 0.5, 1.9, 2, 2.5, 'soft')
      k.box(3.35, 0.7, 0.5, 1.9, 2, 4.7)
      k.box(6, 0.7, 0.5, 1.9, 2, 7.2, 'deep')
    },
  },

  /* A ballot box, with a vote going in. */
  citizenship: {
    hue: '#a44bd0',
    build(k, p) {
      k.box(0, 0, 0, 7, 7, 5.4)
      k.box(-0.3, -0.3, 5.4, 7.6, 7.6, 0.9)
      k.onTop([-0.3, -0.3, 6.3], (d) => d.rect(3.2, 1.5, 1.2, 4.6, p.ink.right, 0.3))
      k.box(3.6, 1.9, 6.3, 0.35, 3.8, 3.3, 'paper')
      k.onRight([3.95, 5.7, 9.6], (d) => d.line([[0.9, 1.5], [1.6, 2.2], [2.9, 0.7]], p.main.left, 0.45))
      k.onLeft([0, 7, 5.4], (d) => d.rect(2.3, 1.7, 2.4, 2, p.main.top, 0.3))
    },
  },

  /* A candle in its holder. */
  'religious-studies': {
    hue: '#7da030',
    build(k, p) {
      k.turn(0, 0, 0, 2.5, 0.9, 'main', 3.5)
      k.disc(0, 0, 0.9, 2.9, p.main.right)
      k.turn(0, 0, 0.9, 1.4, 5, 'paper')
      k.rod([[0, 0, 5.9], [0, 0, 6.5]], p.ink.left, 0.2)
      // the flame, drawn facing the eye
      k.flat(
        [0, 0, 6.4],
        (d) => {
          d.poly([[0, -3.3], [-1.25, -1.1], [-0.75, 0.05], [0, 0.3]], p.spark.top)
          d.poly([[0, -3.3], [1.25, -1.1], [0.75, 0.05], [0, 0.3]], p.spark.left)
          d.poly([[0, -1.5], [-0.5, -0.5], [0, 0.05], [0.5, -0.5]], p.paper.top)
        },
        3.3,
      )
    },
  },

  /* A speech bubble that says it in Spanish. */
  spanish: {
    hue: '#cf3a4d',
    build(k, p) {
      k.extrudeX(
        [
          [0.9, 8.3], [7.7, 8.3], [8.6, 7.4], [8.6, 3.4], [7.7, 2.5], [6.7, 2.5], [7.5, 0.5], [4.7, 2.5], [0.9, 2.5], [0, 3.4], [0, 7.4],
        ],
        1.5,
        1.5,
      )
      k.onRight([1.5, 8.6, 8.3], (d) => d.text('ñ', 4.3, 4.75, 5.4, p.paper.top))
    },
  },
}
