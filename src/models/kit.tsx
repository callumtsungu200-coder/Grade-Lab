/* The model kit.

   Grade Lab's pictures are small models, not drawings: each one is built from
   solids placed in space (boxes, cylinders, cones, balls, extruded shapes),
   then projected to the page the way a technical drawing is, in isometric
   view. Because every model goes through the same projection and the same
   light, they belong together however different the objects are.

     x runs down to the right, y runs down to the left, z is up
     the light makes tops lightest, left-hand faces mid and right-hand faces dark

   Faces are flat colour. There are no gradients, glows or outlines. */

import type { ReactNode } from 'react'

export type V3 = readonly [number, number, number]
export type V2 = readonly [number, number]

const COS = Math.cos(Math.PI / 6)
const SIN = 0.5
/** A circle lying flat projects to an ellipse this much wider, and this much shorter, than its radius. */
const WIDE = COS * Math.SQRT2
const FLAT = SIN * Math.SQRT2

export function project([x, y, z]: V3): [number, number] {
  return [(x - y) * COS, (x + y) * SIN - z]
}

/* ---------------------------------------------------------------- Colour */

type RGB = [number, number, number]

function parse(hex: string): RGB {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function hex(rgb: readonly number[]): string {
  return '#' + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')
}

/** `t` of the way from colour a to colour b. */
export function mix(a: string, b: string, t: number): string {
  const A = parse(a)
  const B = parse(b)
  return hex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t])
}

/** The three tones of one material, for faces that look up, left and right. */
export interface Material {
  top: string
  left: string
  right: string
}

const INK = '#171b1f'

/** A material from one colour: that colour on the left, lifted on top, sunk on the right. */
export function material(base: string, lift = 0.34, sink = 0.24): Material {
  return { top: mix(base, '#ffffff', lift), left: base, right: mix(base, INK, sink) }
}

/** The materials every model can use. `main` is the model's own colour. */
export interface Palette {
  main: Material
  /** the same colour, deeper: for a second part that should sit back */
  deep: Material
  /** the same colour, paler: for a second part that should come forward */
  soft: Material
  /** barely tinted, for glass and screens that are switched off */
  glass: Material
  paper: Material
  ink: Material
  steel: Material
  /** the yellow of the logo's spark: a flame, a tick, one key */
  spark: Material
}

export function palette(hue: string): Palette {
  return {
    main: material(hue),
    deep: material(mix(hue, INK, 0.3), 0.3, 0.26),
    soft: material(mix(hue, '#ffffff', 0.48), 0.5, 0.2),
    glass: { top: mix(hue, '#ffffff', 0.88), left: mix(hue, '#ffffff', 0.78), right: mix(hue, '#ffffff', 0.64) },
    paper: { top: '#fbfaf6', left: '#e8e6dc', right: '#d3d0c3' },
    ink: { top: '#59616a', left: '#2c3238', right: '#16191d' },
    steel: { top: '#dfe3e7', left: '#b9c0c7', right: '#939ba4' },
    spark: { top: '#ffe08a', left: '#ffc533', right: '#e09f0a' },
  }
}

export type MaterialName = keyof Palette

/* ----------------------------------------------------------------- Maths */

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const centre = (pts: readonly V3[]): V3 => {
  const n = pts.length || 1
  return [pts.reduce((t, p) => t + p[0], 0) / n, pts.reduce((t, p) => t + p[1], 0) / n, pts.reduce((t, p) => t + p[2], 0) / n]
}
/** How near the eye a point is: larger is nearer. */
const nearness = (p: V3) => p[0] + p[1] + p[2]
const r2 = (n: number) => Math.round(n * 100) / 100

/** Unit normal of a polygon whose points run anticlockwise seen from outside (Newell's method). */
function normal(points: readonly V3[]): V3 {
  let nx = 0
  let ny = 0
  let nz = 0
  for (let i = 0; i < points.length; i++) {
    const a = points[i]
    const b = points[(i + 1) % points.length]
    nx += (a[1] - b[1]) * (a[2] + b[2])
    ny += (a[2] - b[2]) * (a[0] + b[0])
    nz += (a[0] - b[0]) * (a[1] + b[1])
  }
  const len = Math.hypot(nx, ny, nz) || 1
  return [nx / len, ny / len, nz / len]
}

/** The colour of a face of this material that points this way. */
function lit(n: V3, m: Material): string {
  const wt = Math.max(0, n[2])
  const wl = Math.max(0, n[1])
  const wr = Math.max(0, n[0])
  const sum = wt + wl + wr
  if (sum < 1e-6) return m.right
  const T = parse(m.top)
  const L = parse(m.left)
  const R = parse(m.right)
  const colour = hex([0, 1, 2].map((i) => (T[i] * wt + L[i] * wl + R[i] * wr) / sum))
  // A face that leans over, away from the light, is darker again.
  return n[2] < 0 ? mix(colour, INK, Math.min(0.4, -n[2] * 0.45)) : colour
}

/* ---------------------------------------------------------------- Decals */

/** Flat marks drawn on one face of a solid: a screen, a row of keys, a letter. */
export class Decal {
  nodes: ReactNode[] = []
  private n = 0

  rect(x: number, y: number, w: number, h: number, fill: string, radius = 0): this {
    this.nodes.push(<rect key={this.n++} x={r2(x)} y={r2(y)} width={r2(w)} height={r2(h)} rx={radius} fill={fill} />)
    return this
  }

  circle(cx: number, cy: number, r: number, fill: string): this {
    this.nodes.push(<circle key={this.n++} cx={r2(cx)} cy={r2(cy)} r={r2(r)} fill={fill} />)
    return this
  }

  poly(points: readonly V2[], fill: string): this {
    this.nodes.push(<polygon key={this.n++} points={points.map((p) => `${r2(p[0])},${r2(p[1])}`).join(' ')} fill={fill} />)
    return this
  }

  /** A stroked line through the points, with round ends. */
  line(points: readonly V2[], stroke: string, width: number): this {
    this.nodes.push(
      <polyline
        key={this.n++}
        points={points.map((p) => `${r2(p[0])},${r2(p[1])}`).join(' ')}
        fill="none"
        stroke={stroke}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
      />,
    )
    return this
  }

  /** Lettering. Used sparingly: a single letter or mark that names the object. */
  text(value: string, x: number, y: number, size: number, fill: string, weight = 800): this {
    this.nodes.push(
      <text key={this.n++} x={r2(x)} y={r2(y)} fontSize={size} fontWeight={weight} fontFamily="Geist, system-ui, sans-serif" textAnchor="middle" fill={fill}>
        {value}
      </text>,
    )
    return this
  }
}

/* ------------------------------------------------------------------- Kit */

export class Kit {
  private nodes: ReactNode[] = []
  private n = 0
  private x0 = Infinity
  private y0 = Infinity
  private x1 = -Infinity
  private y1 = -Infinity

  constructor(readonly pal: Palette) {}

  private mat(m: MaterialName | Material): Material {
    return typeof m === 'string' ? this.pal[m] : m
  }

  private grow(x: number, y: number) {
    if (x < this.x0) this.x0 = x
    if (x > this.x1) this.x1 = x
    if (y < this.y0) this.y0 = y
    if (y > this.y1) this.y1 = y
  }

  private points(pts: readonly V3[]): string {
    return pts
      .map((p) => {
        const [x, y] = project(p)
        this.grow(x, y)
        return `${r2(x)},${r2(y)}`
      })
      .join(' ')
  }

  /** A flat shape in space, in exactly this colour. */
  shape(pts: readonly V3[], fill: string): this {
    // A hairline stroke of the same colour closes the seams between faces.
    this.nodes.push(<polygon key={this.n++} points={this.points(pts)} fill={fill} stroke={fill} strokeWidth={0.1} strokeLinejoin="round" />)
    return this
  }

  /** A face of a solid: coloured by the way it points, and left out if it
      points away from the eye. The order of the points says which way that is;
      `solid` and `extrude` work it out for you, so prefer those. */
  face(pts: readonly V3[], m: MaterialName | Material = 'main'): this {
    const n = normal(pts)
    if (n[0] + n[1] + n[2] <= 1e-6) return this
    return this.shape(pts, lit(n, this.mat(m)))
  }

  /** The faces of one convex solid, in any order and either way round. */
  solid(faces: readonly (readonly V3[])[], m: MaterialName | Material = 'main'): this {
    const middle = centre(faces.flat())
    const outward = faces.map((f) => (dot(normal(f), sub(centre(f), middle)) < 0 ? [...f].reverse() : f))
    outward.sort((a, b) => nearness(centre(a)) - nearness(centre(b)))
    outward.forEach((f) => this.face(f, m))
    return this
  }

  /** A box with one corner at (x, y, z), w along x, d along y and h tall. */
  box(x: number, y: number, z: number, w: number, d: number, h: number, m: MaterialName | Material = 'main'): this {
    const mt = this.mat(m)
    const X = x + w
    const Y = y + d
    const Z = z + h
    this.shape([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], mt.top)
    this.shape([[x, Y, Z], [X, Y, Z], [X, Y, z], [x, Y, z]], mt.left)
    this.shape([[X, y, Z], [X, Y, Z], [X, Y, z], [X, y, z]], mt.right)
    return this
  }

  /** A flat outline in space (`cap`, the face nearest the eye) pushed back by
      `back` to give it thickness. The outline may be any simple shape. */
  extrude(cap: readonly V3[], back: V3, m: MaterialName | Material = 'main'): this {
    let front = [...cap]
    if (dot(normal(front), back) > 0) front = front.reverse()
    const n = normal(front)
    const walls: V3[][] = []
    for (let i = 0; i < front.length; i++) {
      const a = front[i]
      const b = front[(i + 1) % front.length]
      const wall: V3[] = [a, b, add(b, back), add(a, back)]
      walls.push(dot(normal(wall), cross(sub(b, a), n)) < 0 ? wall.reverse() : wall)
    }
    walls.sort((p, q) => nearness(centre(p)) - nearness(centre(q)))
    walls.forEach((w) => this.face(w, m))
    return this.face(front, m)
  }

  /** A shape drawn on the ground (x, y), its top at height `top`, h thick. */
  extrudeZ(profile: readonly V2[], top: number, h: number, m: MaterialName | Material = 'main'): this {
    return this.extrude(profile.map((p) => [p[0], p[1], top] as V3), [0, 0, -h], m)
  }

  /** A shape drawn on a left-facing wall (x across, z up) at `y`, d thick. */
  extrudeY(profile: readonly V2[], y: number, d: number, m: MaterialName | Material = 'main'): this {
    return this.extrude(profile.map((p) => [p[0], y, p[1]] as V3), [0, -d, 0], m)
  }

  /** A shape drawn on a right-facing wall (y across, z up) at `x`, w thick. */
  extrudeX(profile: readonly V2[], x: number, w: number, m: MaterialName | Material = 'main'): this {
    return this.extrude(profile.map((p) => [x, p[0], p[1]] as V3), [-w, 0, 0], m)
  }

  /** A pyramid or spike: a flat base and a point. */
  spike(base: readonly V3[], tip: V3, m: MaterialName | Material = 'main'): this {
    const faces: V3[][] = [[...base]]
    for (let i = 0; i < base.length; i++) faces.push([base[i], base[(i + 1) % base.length], tip])
    return this.solid(faces, m)
  }

  /** An upright cylinder, or a cone or tapered pot when the top radius differs. */
  turn(cx: number, cy: number, z: number, r: number, h: number, m: MaterialName | Material = 'main', topRadius = r, cap?: string): this {
    const mt = this.mat(m)
    const [X, Yb] = project([cx, cy, z])
    const Yt = Yb - h
    const rx0 = r * WIDE
    const ry0 = r * FLAT
    const rx1 = topRadius * WIDE
    const ry1 = topRadius * FLAT
    this.grow(X - Math.max(rx0, rx1), Yt - ry1)
    this.grow(X + Math.max(rx0, rx1), Yb + ry0)
    const f = (v: number) => r2(v)
    this.nodes.push(
      <path key={this.n++} d={`M${f(X - rx1)},${f(Yt)} L${f(X - rx0)},${f(Yb)} A${f(rx0)},${f(ry0)} 0 0 0 ${f(X + rx0)},${f(Yb)} L${f(X + rx1)},${f(Yt)} Z`} fill={mt.left} />,
      <path key={this.n++} d={`M${f(X)},${f(Yt)} L${f(X)},${f(Yb + ry0)} A${f(rx0)},${f(ry0)} 0 0 0 ${f(X + rx0)},${f(Yb)} L${f(X + rx1)},${f(Yt)} Z`} fill={mt.right} />,
    )
    if (topRadius > 0) this.nodes.push(<ellipse key={this.n++} cx={f(X)} cy={f(Yt)} rx={f(rx1)} ry={f(ry1)} fill={cap ?? mt.top} />)
    return this
  }

  /** A flat disc lying at height z: the surface of a liquid, a plate, a shadow. */
  disc(cx: number, cy: number, z: number, r: number, fill: string): this {
    const [X, Y] = project([cx, cy, z])
    this.grow(X - r * WIDE, Y - r * FLAT)
    this.grow(X + r * WIDE, Y + r * FLAT)
    this.nodes.push(<ellipse key={this.n++} cx={r2(X)} cy={r2(Y)} rx={r2(r * WIDE)} ry={r2(r * FLAT)} fill={fill} />)
    return this
  }

  /** A ball: one flat colour, a lit edge and a shaded edge. */
  ball(cx: number, cy: number, cz: number, r: number, m: MaterialName | Material = 'main'): this {
    const mt = this.mat(m)
    const [X, Y] = project([cx, cy, cz])
    const R = r * WIDE
    this.grow(X - R, Y - R)
    this.grow(X + R, Y + R)
    const at = (deg: number): [number, number] => [X + R * Math.cos((deg * Math.PI) / 180), Y + R * Math.sin((deg * Math.PI) / 180)]
    const crescent = (from: number, to: number, inner: number) => {
      const [ax, ay] = at(from)
      const [bx, by] = at(to)
      return `M${r2(ax)},${r2(ay)} A${r2(R)},${r2(R)} 0 0 1 ${r2(bx)},${r2(by)} A${r2(R * inner)},${r2(R * inner)} 0 0 0 ${r2(ax)},${r2(ay)} Z`
    }
    this.nodes.push(
      <circle key={this.n++} cx={r2(X)} cy={r2(Y)} r={r2(R)} fill={mt.left} />,
      <path key={this.n++} d={crescent(-38, 128, 1.5)} fill={mt.right} />,
      <path key={this.n++} d={crescent(168, 262, 1.7)} fill={mt.top} />,
    )
    return this
  }

  /** A faceted solid of revolution: rings of [radius, height] from the bottom
      up, joined by flat faces. A radius of 0 makes a point. `turnBy` rotates
      the facets (degrees) so the right ones face the eye. */
  lathe(cx: number, cy: number, rings: readonly V2[], sides: number, m: MaterialName | Material = 'main', turnBy = 30): this {
    const ring = ([r, z]: V2): V3[] =>
      Array.from({ length: sides }, (_, i) => {
        const a = ((turnBy + (360 / sides) * i) * Math.PI) / 180
        return [cx + r * Math.cos(a), cy + r * Math.sin(a), z] as V3
      })
    const faces: V3[][] = []
    for (let i = 0; i < rings.length - 1; i++) {
      const lower = ring(rings[i])
      const upper = ring(rings[i + 1])
      for (let j = 0; j < sides; j++) {
        const k = (j + 1) % sides
        if (rings[i][0] === 0) faces.push([lower[j], upper[j], upper[k]])
        else if (rings[i + 1][0] === 0) faces.push([lower[j], lower[k], upper[j]])
        else faces.push([lower[j], lower[k], upper[k], upper[j]])
      }
    }
    const last = rings[rings.length - 1]
    if (last[0] > 0) faces.push(ring(last))
    if (rings[0][0] > 0) faces.push(ring(rings[0]))
    return this.solid(faces, m)
  }

  /** Half a ball, flat side down, sitting at height z. */
  dome(cx: number, cy: number, z: number, r: number, m: MaterialName | Material = 'main'): this {
    const mt = this.mat(m)
    const [X, Y] = project([cx, cy, z])
    const R = r * WIDE
    const ry = r * FLAT
    this.grow(X - R, Y - R)
    this.grow(X + R, Y + ry)
    const f = (v: number) => r2(v)
    this.nodes.push(
      <path key={this.n++} d={`M${f(X - R)},${f(Y)} A${f(R)},${f(R)} 0 0 1 ${f(X + R)},${f(Y)} A${f(R)},${f(ry)} 0 0 1 ${f(X - R)},${f(Y)} Z`} fill={mt.left} />,
      <path
        key={this.n++}
        d={`M${f(X + R * Math.cos(-0.66))},${f(Y + R * Math.sin(-0.66))} A${f(R)},${f(R)} 0 0 1 ${f(X + R)},${f(Y)} A${f(R)},${f(ry)} 0 0 1 ${f(X)},${f(Y + ry)} A${f(R * 1.5)},${f(R * 1.5)} 0 0 0 ${f(X + R * Math.cos(-0.66))},${f(Y + R * Math.sin(-0.66))} Z`}
        fill={mt.right}
      />,
      <path
        key={this.n++}
        d={`M${f(X + R * Math.cos(2.93))},${f(Y + R * Math.sin(2.93))} A${f(R)},${f(R)} 0 0 1 ${f(X + R * Math.cos(4.57))},${f(Y + R * Math.sin(4.57))} A${f(R * 1.7)},${f(R * 1.7)} 0 0 0 ${f(X + R * Math.cos(2.93))},${f(Y + R * Math.sin(2.93))} Z`}
        fill={mt.top}
      />,
    )
    return this
  }

  /** A thin rod or wire between points in space. */
  rod(pts: readonly V3[], stroke: string, width: number): this {
    const flat = pts.map((p) => project(p))
    flat.forEach(([x, y]) => {
      this.grow(x - width / 2, y - width / 2)
      this.grow(x + width / 2, y + width / 2)
    })
    this.nodes.push(
      <polyline
        key={this.n++}
        points={flat.map(([x, y]) => `${r2(x)},${r2(y)}`).join(' ')}
        fill="none"
        stroke={stroke}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
      />,
    )
    return this
  }

  /** Draw flat marks on a plane in space. `origin` is where the marks' (0, 0)
      sits; `u` and `v` are the directions their x and y run in. */
  plane(origin: V3, u: V3, v: V3, draw: (d: Decal) => void): this {
    const [ox, oy] = project(origin)
    const [ux, uy] = project(u)
    const [vx, vy] = project(v)
    const d = new Decal()
    draw(d)
    this.nodes.push(
      <g key={this.n++} transform={`matrix(${r2(ux)} ${r2(uy)} ${r2(vx)} ${r2(vy)} ${r2(ox)} ${r2(oy)})`}>
        {d.nodes}
      </g>,
    )
    return this
  }

  /** Marks on a left-facing wall. (0, 0) is the wall's top corner at `origin`; x runs along the wall, y runs down it. */
  onLeft(origin: V3, draw: (d: Decal) => void): this {
    return this.plane(origin, [1, 0, 0], [0, 0, -1], draw)
  }

  /** Marks on a right-facing wall. (0, 0) is the wall's near top corner at `origin`; x runs away along the wall, y runs down it. */
  onRight(origin: V3, draw: (d: Decal) => void): this {
    return this.plane(origin, [0, -1, 0], [0, 0, -1], draw)
  }

  /** Marks on a top. (0, 0) is the far corner at `origin`; x runs down to the right, y down to the left. */
  onTop(origin: V3, draw: (d: Decal) => void): this {
    return this.plane(origin, [1, 0, 0], [0, 1, 0], draw)
  }

  /** Anything drawn straight onto the page, in the model's own flat units, with (0, 0) at a point in space. */
  flat(origin: V3, draw: (d: Decal) => void, extent = 0): this {
    const [ox, oy] = project(origin)
    if (extent) {
      this.grow(ox - extent, oy - extent)
      this.grow(ox + extent, oy + extent)
    }
    const d = new Decal()
    draw(d)
    this.nodes.push(
      <g key={this.n++} transform={`translate(${r2(ox)} ${r2(oy)})`}>
        {d.nodes}
      </g>,
    )
    return this
  }

  /** The finished model, scaled and centred to sit in a 48 by 48 frame. */
  finish(zoom = 1): { nodes: ReactNode[]; transform: string } {
    const w = this.x1 - this.x0
    const h = this.y1 - this.y0
    const scale = (44 / Math.max(w, h, 1e-6)) * zoom
    const tx = 24 - ((this.x0 + this.x1) / 2) * scale
    const ty = 24 - ((this.y0 + this.y1) / 2) * scale
    return { nodes: this.nodes, transform: `translate(${r2(tx)} ${r2(ty)}) scale(${Math.round(scale * 1000) / 1000})` }
  }
}
