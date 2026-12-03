/* The avatars sold in the shop, as models. Characters are built from blocks,
   the way a figure in a model kit is; objects are built like the rest. */

import type { V2, V3 } from './kit'
import type { ModelDef } from './subjects'

const GOLD = '#e0a31a'

/** A square on a top face, as the base of a spike. */
const square = (x: number, y: number, z: number, s: number): V3[] => [[x, y, z], [x + s, y, z], [x + s, y + s, z], [x, y + s, z]]

export const AVATAR_MODELS: Record<string, ModelDef> = {
  owl: {
    hue: '#9a6a3c',
    build(k, p) {
      k.box(0, 0, 0, 5.6, 5.6, 6.2)
      k.onLeft([0, 5.6, 6.2], (d) => {
        d.rect(2.5, 3.4, 3.1, 2.8, p.soft.left, 0.4)
        d.circle(3.8, 1.9, 1.2, p.paper.top)
        d.circle(4, 2, 0.52, p.ink.right)
      })
      k.onRight([5.6, 5.6, 6.2], (d) => {
        d.rect(0, 3.4, 3.1, 2.8, p.soft.right, 0.4)
        d.circle(1.8, 1.9, 1.2, p.paper.left)
        d.circle(1.6, 2, 0.52, p.ink.right)
      })
      k.spike(square(0, 3.9, 6.2, 1.7), [0.5, 5.1, 8])
      k.spike(square(3.9, 0, 6.2, 1.7), [5.1, 0.5, 8])
      k.spike([[5.6, 4.6, 4], [4.6, 5.6, 4], [5.6, 5.6, 2.9]], [6.5, 6.5, 3.6], 'spark')
    },
  },

  fox: {
    hue: '#e8702a',
    build(k, p) {
      k.box(0, 0, 0, 6, 6, 4.8)
      k.onLeft([0, 6, 4.8], (d) => {
        d.poly([[6, 2.3], [6, 4.8], [2.6, 4.8]], p.paper.left)
        d.rect(3.5, 1.2, 0.95, 1.05, p.ink.right, 0.25)
      })
      k.onRight([6, 6, 4.8], (d) => {
        d.poly([[0, 2.3], [0, 4.8], [3.4, 4.8]], p.paper.right)
        d.rect(1.55, 1.2, 0.95, 1.05, p.ink.right, 0.25)
      })
      k.spike(square(0, 4, 4.8, 2), [0.7, 5.3, 7.3])
      k.spike(square(4, 0, 4.8, 2), [5.3, 0.7, 7.3])
      k.box(4.4, 4.4, 0, 2.4, 2.4, 1.9, 'paper')
      k.box(6.2, 6.2, 1.25, 0.7, 0.7, 0.7, 'ink')
    },
  },

  /* A fin, and the water it is cutting through. */
  shark: {
    hue: '#3d8fc4',
    build(k, p) {
      k.box(0, 0, 0, 8, 8, 1.3)
      k.onTop([0, 0, 1.3], (d) => {
        d.line([[1.1, 6], [2.1, 5.4], [3.1, 6], [4.1, 5.4]], p.soft.top, 0.3)
        d.line([[4.9, 2.3], [5.9, 1.7], [6.9, 2.3]], p.soft.top, 0.3)
      })
      k.extrudeY([[1.8, 1.3], [3.4, 3.5], [5.5, 6], [5.9, 3.6], [6.4, 1.3]], 4.35, 0.7, 'steel')
    },
  },

  goat: {
    hue: '#b7ae9d',
    build(k, p) {
      k.box(0, 0, 1.4, 5, 5, 5.2)
      k.onLeft([0, 5, 6.6], (d) => d.rect(2.9, 1.6, 1.1, 0.6, p.ink.right, 0.2))
      k.onRight([5, 5, 6.6], (d) => d.rect(1, 1.6, 1.1, 0.6, p.ink.right, 0.2))
      k.spike(square(0, 3.6, 6.6, 1.3), [-1.5, 2.4, 9.8], 'ink')
      k.spike(square(3.6, 0, 6.6, 1.3), [2.4, -1.5, 9.8], 'ink')
      k.spike(square(4, 4, 1.4, 1.8).reverse(), [5.2, 5.2, -0.3], 'paper')
      k.box(3.2, 3.2, 1.4, 2.6, 2.6, 2.2, 'soft')
      k.box(5.25, 5.25, 2.95, 0.6, 0.6, 0.55, 'ink')
    },
  },

  alien: {
    hue: '#57b947',
    build(k, p) {
      k.box(0, 0, 0, 6, 6, 6.4)
      k.onLeft([0, 6, 6.4], (d) => {
        d.poly([[2.2, 1.7], [5.3, 2.5], [5.3, 4.2], [2.9, 3.5]], p.ink.right)
        d.circle(4.6, 3, 0.3, p.paper.top)
      })
      k.onRight([6, 6, 6.4], (d) => {
        d.poly([[0.7, 2.5], [3.8, 1.7], [3.1, 3.5], [0.7, 4.2]], p.ink.right)
        d.circle(1.4, 3, 0.3, p.paper.top)
      })
      for (const [x, y] of [[1.3, 4.3], [4.3, 1.3]] as V2[]) {
        k.rod([[x, y, 6.4], [x - 0.5, y - 0.5, 8.2]], p.main.right, 0.3)
        k.ball(x - 0.5, y - 0.5, 8.5, 0.5, 'spark')
      }
    },
  },

  brain: {
    hue: '#e56f9d',
    build(k, p) {
      k.extrudeZ([[0.9, 0], [5.7, 0], [6.6, 0.9], [6.6, 4.7], [5.7, 5.6], [0.9, 5.6], [0, 4.7], [0, 0.9]], 4.6, 4.6)
      const fold = p.main.right
      k.onTop([0, 0, 4.6], (d) => {
        d.line([[3.3, 0.3], [3.3, 5.3]], p.deep.left, 0.34)
        d.line([[0.8, 1.3], [2.2, 1.3], [2.2, 2.7], [1, 2.7]], fold, 0.3)
        d.line([[1, 4.1], [2.3, 4.1]], fold, 0.3)
        d.line([[5.8, 1.5], [4.4, 1.5], [4.4, 3], [5.6, 3]], fold, 0.3)
        d.line([[4.4, 4.3], [5.6, 4.3]], fold, 0.3)
      })
      k.onLeft([0.9, 5.6, 4.6], (d) => {
        d.line([[0.5, 1.2], [1.8, 1.2], [1.8, 2.5], [3.2, 2.5]], p.deep.left, 0.3)
        d.line([[2.6, 0.9], [4.3, 0.9]], p.deep.left, 0.3)
        d.line([[0.7, 3.6], [2.2, 3.6]], p.deep.left, 0.3)
        d.line([[3.4, 3.7], [4.4, 3.7], [4.4, 2.2]], p.deep.left, 0.3)
      })
      k.onRight([6.6, 4.7, 4.6], (d) => {
        d.line([[0.5, 1.1], [1.8, 1.1], [1.8, 2.4]], p.deep.right, 0.3)
        d.line([[2.6, 1.8], [3.4, 1.8]], p.deep.right, 0.3)
        d.line([[0.6, 3.5], [2.8, 3.5]], p.deep.right, 0.3)
      })
    },
  },

  rocket: {
    hue: '#e04e4e',
    build(k, p) {
      k.lathe(0, 0, [[0, -1.7], [0.75, -0.3], [0.6, 0.9]], 6, 'spark')
      k.turn(0, 0, 0.9, 1, 0.8, 'ink')
      k.turn(0, 0, 1.7, 1.55, 5, 'paper')
      k.turn(0, 0, 6.7, 1.55, 2.9, 'main', 0)
      k.flat([1.1, 1.1, 5], (d) => {
        d.circle(0, 0, 0.8, p.ink.left)
        d.circle(0, 0, 0.5, p.main.top)
      })
      const fin: V2[] = [[1.4, 1.7], [3.3, 0.2], [3.3, 1.5], [1.4, 3.9]]
      k.extrudeY(fin, 0.25, 0.5)
      k.extrudeX(fin, 0.25, 0.5)
    },
  },

  'test-tube': {
    hue: '#12a594',
    build(k, p) {
      k.box(-2.2, -2.2, 0, 4.4, 4.4, 1.3, 'ink')
      k.turn(0, 0, 1.3, 1.3, 2.7, 'main')
      k.turn(0, 0, 4, 1.3, 3.7, 'glass')
      k.turn(0, 0, 7.7, 1.55, 0.35, 'glass')
      k.disc(0, 0, 8.05, 1, p.glass.right)
      k.flat([0.6, 0.6, 2.9], (d) => d.circle(0, 0, 0.26, p.main.top))
      k.flat([0.2, 1, 2.1], (d) => d.circle(0, 0, 0.18, p.main.top))
    },
  },

  crown: {
    hue: GOLD,
    build(k, p) {
      k.turn(0, 0, 0, 3, 1.7, 'main', 3, p.deep.right)
      const at = (deg: number, r: number, z: number): V3 => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180), z]
      const near = (deg: number) => Math.cos((deg * Math.PI) / 180) + Math.sin((deg * Math.PI) / 180)
      ;[45, 117, 189, 261, 333]
        .sort((a, b) => near(a) - near(b))
        .forEach((deg) => {
          k.spike([at(deg - 21, 3, 1.7), at(deg + 21, 3, 1.7), at(deg + 21, 2.3, 1.7), at(deg - 21, 2.3, 1.7)], at(deg, 2.75, 4.5))
          const [x, y, z] = at(deg, 2.75, 4.7)
          k.ball(x, y, z, 0.36, 'paper')
        })
    },
  },
}

/** Which model a shop avatar is shown as. */
export const AVATAR_MODEL: Record<string, string> = {
  'av-owl': 'owl',
  'av-rocket': 'rocket',
  'av-fox': 'fox',
  'av-chem': 'test-tube',
  'av-brain': 'brain',
  'av-blaze': 'flame',
  'av-shark': 'shark',
  'av-goat': 'goat',
  'av-crown': 'crown',
  'av-alien': 'alien',
}
