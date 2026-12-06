/* Geometry and measures, described in words so that no diagram is needed:
   area and perimeter, circles, volume, angles in polygons, Pythagoras,
   trigonometry, similar shapes, vectors, and the Higher-only sine and
   cosine rules and spheres and cones. */

import * as Fr from '../fraction'
import { br, fixed, fmt, money } from '../format'
import { approx, close, deg, exact, need, point, pointAccept, show, showApprox, text, toDeg, type Gen, type NumOpts } from './helpers'
import type { TopicDef } from '../topics'

const PI = Math.PI
type P2 = [number, number]

/** Area of a polygon from its vertices (the shoelace formula). */
const shoelace = (pts: P2[]): number => Math.abs(pts.reduce((s, [x, y], i) => s + x * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * y, 0)) / 2
const dist = (a: P2, b: P2): number => Math.hypot(a[0] - b[0], a[1] - b[1])

/* ---------- area and perimeter ---------- */

const areaPerimeter: Gen = (r, d) => {
  const u = r.pick(['cm', 'm', 'mm'])
  const a2: NumOpts = { unit: `${u}²` }
  const a1: NumOpts = { unit: u }
  if (d === 1) {
    const l = r.int(4, 25)
    const w = r.int(2, 15)
    need(l > w)
    const area = r.bool()
    const value = area ? l * w : 2 * (l + w)
    return {
      prompt: `A rectangle is ${l} ${u} long and ${w} ${u} wide. Work out its ${area ? 'area' : 'perimeter'}.`,
      ...exact(value, area ? a2 : a1),
      steps: area ? [`Area of a rectangle = length × width`, `${l} × ${w} = ${value} ${u}²`] : [`Perimeter = 2 × (length + width)`, `2 × (${l} + ${w}) = 2 × ${l + w} = ${value} ${u}`],
      why: area ? 'Area counts the unit squares that cover the shape: there are ' + w + ' rows of ' + l + ' squares.' : 'The perimeter is the distance all the way round: two lengths and two widths.',
      mistakes: [area ? `Working out the perimeter instead gives ${2 * (l + w)}.` : `Working out the area instead gives ${l * w}.`, area ? `Adding the sides instead of multiplying gives ${l + w}.` : `Adding only one length and one width gives ${l + w}.`],
      wrong: [area ? 2 * (l + w) : l * w, l + w, value * 2, value + l].map((x) => show(x, area ? a2 : a1)),
      verify: () => {
        if (!area) return l + w + l + w === value
        let squares = 0
        for (let row = 0; row < w; row++) squares += l
        return squares === value
      },
      params: { shape: 'rectangle', l, w, find: area ? 'area' : 'perimeter', value },
    }
  }
  if (d === 2) {
    const k = r.int(0, 2)
    const b = r.int(4, 20)
    const h = r.int(3, 14)
    const slant = h + r.int(1, 4)
    const shift = r.int(1, 3)
    if (k === 0) {
      const value = (b * h) / 2
      return {
        prompt: `A triangle has a base of ${b} ${u} and a perpendicular height of ${h} ${u}. Work out the area of the triangle.`,
        ...exact(value, a2),
        steps: [`Area of a triangle = ½ × base × height`, `½ × ${b} × ${h} = ½ × ${b * h}`, `= ${fmt(value)} ${u}²`],
        why: 'A triangle is half of the rectangle (or parallelogram) with the same base and height.',
        mistakes: [`Forgetting to halve gives ${b * h} ${u}².`, `Adding the base and height gives ${b + h} ${u}².`],
        wrong: [b * h, b + h, (b + h) / 2, value * 4].map((x) => show(x, a2)),
        verify: () => close(shoelace([[0, 0], [b, 0], [shift, h]]), value),
        params: { shape: 'triangle', b, h, value },
      }
    }
    if (k === 1) {
      const value = b * h
      return {
        prompt: `A parallelogram has a base of ${b} ${u}, a perpendicular height of ${h} ${u} and sloping sides of length ${slant} ${u}. Work out the area of the parallelogram.`,
        ...exact(value, a2),
        steps: [`Area of a parallelogram = base × perpendicular height`, `The sloping side is not needed`, `${b} × ${h} = ${value} ${u}²`],
        why: 'Cutting a triangle off one end of a parallelogram and moving it to the other end makes a rectangle with the same base and perpendicular height.',
        mistakes: [`Using the sloping side instead of the perpendicular height gives ${b * slant} ${u}².`, `Halving, as for a triangle, gives ${fmt(value / 2)} ${u}².`],
        wrong: [b * slant, value / 2, 2 * (b + slant), b * h * slant].map((x) => show(x, a2)),
        verify: () => close(shoelace([[0, 0], [b, 0], [b + shift, h], [shift, h]]), value),
        params: { shape: 'parallelogram', b, h, value },
      }
    }
    const top = r.int(2, b - 1)
    const value = ((top + b) * h) / 2
    return {
      prompt: `A trapezium has parallel sides of length ${top} ${u} and ${b} ${u}. The perpendicular distance between the parallel sides is ${h} ${u}. Work out the area of the trapezium.`,
      ...exact(value, a2),
      steps: [`Area of a trapezium = ½ × (sum of the parallel sides) × height`, `½ × (${top} + ${b}) × ${h} = ½ × ${top + b} × ${h}`, `= ${fmt(value)} ${u}²`],
      why: 'Two identical trapezia fit together to make a parallelogram with base (a + b) and the same height, so one trapezium is half of that.',
      mistakes: [`Forgetting to halve gives ${(top + b) * h} ${u}².`, `Multiplying all three lengths gives ${top * b * h} ${u}².`],
      wrong: [(top + b) * h, top * b * h, (top * b * h) / 2, b * h].map((x) => show(x, a2)),
      verify: () => close(shoelace([[0, 0], [b, 0], [shift + top, h], [shift, h]]), value) && close(top * h + ((b - top) * h) / 2, value),
      params: { shape: 'trapezium', a: top, b, h, value },
    }
  }
  if (r.bool()) {
    const l = r.int(5, 20)
    const w = r.int(2, 14)
    need(l !== w)
    const area = l * w
    const value = 2 * (l + w)
    return {
      prompt: `A rectangle has an area of ${area} ${u}². The length of the rectangle is ${l} ${u}. Work out the perimeter of the rectangle.`,
      ...exact(value, a1),
      steps: [`Width = area ÷ length = ${area} ÷ ${l} = ${w} ${u}`, `Perimeter = 2 × (${l} + ${w})`, `= ${value} ${u}`],
      why: 'Area = length × width, so dividing the area by the length gives the missing width. The perimeter then needs both.',
      mistakes: [`Dividing the area by 4, as if the shape were a square, gives ${fmt(area / 4, 2)} ${u}.`, `Giving the width, ${w} ${u}, instead of the perimeter.`],
      wrong: [Number(fmt(area / 4, 2)), w, l + w, 2 * (l + area)].map((x) => show(x, a1)),
      verify: () => (value / 2 - l) * l === area,
      params: { shape: 'rectangle-reverse', area, l, value },
    }
  }
  const l = r.int(8, 20)
  const w = r.int(5, 12)
  const s = r.int(2, 4)
  const price = r.int(8, 40) * 25
  const grass = l * w - s * s
  const value = (grass * price) / 100
  const om: NumOpts = { money: true }
  return {
    prompt: `A rectangular garden is ${l} m long and ${w} m wide. It contains a square pond with sides of ${s} m. The rest of the garden is covered with turf that costs ${money(price / 100)} per square metre. Work out the total cost of the turf.`,
    ...exact(value, om),
    steps: [`Area of the garden = ${l} × ${w} = ${l * w} m²`, `Area of the pond = ${s} × ${s} = ${s * s} m²`, `Area of turf = ${l * w} − ${s * s} = ${grass} m²`, `Cost = ${grass} × ${money(price / 100)} = ${money(value)}`],
    why: 'The turf covers the garden except the pond, so the pond area is subtracted before multiplying by the cost of each square metre.',
    mistakes: [`Forgetting to subtract the pond gives ${money((l * w * price) / 100)}.`, `Subtracting the pond's side length rather than its area gives ${money(((l * w - s) * price) / 100)}.`],
    wrong: [(l * w * price) / 100, ((l * w - s) * price) / 100, ((l * w - 4 * s) * price) / 100, ((l * w + s * s) * price) / 100].map((x) => show(x, om)),
    verify: () => Math.round(value * 100) === (shoelace([[0, 0], [l, 0], [l, w], [0, w]]) - shoelace([[0, 0], [s, 0], [s, s], [0, s]])) * price,
    params: { shape: 'garden', l, w, s, price: price / 100, value },
  }
}

/* ---------- circles ---------- */

const piText = (coef: number, unit: string) => text(`${fmt(coef)}π ${unit}`, [`${fmt(coef)}π`, `${fmt(coef)}pi`, `${fmt(coef)} pi ${unit.replace('²', '^2')}`])

const circles: Gen = (r, d) => {
  const u = r.pick(['cm', 'm', 'mm'])
  const rad = r.int(2, 20)
  if (d === 1) {
    const area = r.bool()
    const value = area ? PI * rad * rad : 2 * PI * rad
    const o: NumOpts = { unit: area ? `${u}²` : u }
    return {
      prompt: `A circle has a radius of ${rad} ${u}. Work out its ${area ? 'area' : 'circumference'}. Give your answer correct to 1 decimal place.`,
      ...approx(value, 1, o),
      steps: area ? [`Area = π × r²`, `π × ${rad}² = π × ${rad * rad}`, `= ${showApprox(value, 1, o)}`] : [`Circumference = 2 × π × r`, `2 × π × ${rad} = ${2 * rad}π`, `= ${showApprox(value, 1, o)}`],
      why: area ? 'The area of a circle is π times the square of its radius.' : 'The circumference is π times the diameter, and the diameter is twice the radius.',
      mistakes: [area ? `Using the circumference formula 2πr gives ${fixed(2 * PI * rad, 1)}.` : `Using the area formula πr² gives ${fixed(PI * rad * rad, 1)}.`, area ? `Squaring π × r instead of just r gives ${fixed((PI * rad) ** 2, 1)}.` : `Forgetting to double the radius gives ${fixed(PI * rad, 1)}.`],
      wrong: [area ? 2 * PI * rad : PI * rad * rad, area ? (PI * rad) ** 2 : PI * rad, area ? PI * rad * 2 * 2 : 4 * PI * rad, value / 2].map((x) => showApprox(x, 1, o)),
      verify: () => close(area ? Math.sqrt(value / PI) : value / PI / 2, rad),
      params: { radius: rad, find: area ? 'area' : 'circumference', value },
    }
  }
  if (d === 2) {
    const diam = 2 * rad
    if (r.bool()) {
      const o: NumOpts = { unit: `${u}²` }
      const value = PI * rad * rad
      return {
        prompt: `A circle has a diameter of ${diam} ${u}. Work out its area. Give your answer correct to 1 decimal place.`,
        ...approx(value, 1, o),
        steps: [`Radius = diameter ÷ 2 = ${diam} ÷ 2 = ${rad} ${u}`, `Area = π × r² = π × ${rad}²`, `= ${showApprox(value, 1, o)}`],
        why: 'The area formula uses the radius, so the diameter is halved first.',
        mistakes: [`Using the diameter as the radius gives ${fixed(PI * diam * diam, 1)} ${u}².`, `Working out the circumference instead gives ${fixed(PI * diam, 1)}.`],
        wrong: [PI * diam * diam, PI * diam, PI * rad, (PI * diam * diam) / 2].map((x) => showApprox(x, 1, o)),
        verify: () => close(2 * Math.sqrt(value / PI), diam),
        params: { radius: rad, find: 'area', value },
      }
    }
    const area = r.bool()
    const coef = area ? rad * rad : 2 * rad
    const unit = area ? `${u}²` : u
    return {
      prompt: `A circle has a radius of ${rad} ${u}. Work out its ${area ? 'area' : 'circumference'}. Give your answer in terms of π.`,
      ...piText(coef, unit),
      steps: area ? [`Area = π × r² = π × ${rad}²`, `${rad}² = ${rad * rad}`, `Area = ${rad * rad}π ${unit}`] : [`Circumference = 2 × π × r = 2 × π × ${rad}`, `2 × ${rad} = ${2 * rad}`, `Circumference = ${2 * rad}π ${unit}`],
      why: 'Leaving π as a symbol keeps the answer exact. Only the numbers are multiplied together.',
      mistakes: [area ? `Doubling the radius instead of squaring gives ${2 * rad}π.` : `Squaring the radius gives ${rad * rad}π, which is the area.`, `Multiplying by 3.14 and rounding, which does not give an answer in terms of π.`],
      wrong: [`${area ? 2 * rad : rad * rad}π ${unit}`, `${rad}π ${unit}`, `${coef * 2}π ${unit}`, `${area ? rad * rad * rad : 4 * rad}π ${unit}`, `${coef + 1}π ${unit}`],
      verify: () => close(coef * PI, area ? PI * rad * rad : PI * 2 * rad) && close(area ? Math.sqrt(coef) : coef / 2, rad),
      params: { radius: rad, find: area ? 'area-pi' : 'circumference-pi', coef },
    }
  }
  if (r.bool()) {
    const diam = r.int(4, 30)
    const value = (PI * diam) / 2 + diam
    const o: NumOpts = { unit: u }
    return {
      prompt: `A semicircle has a diameter of ${diam} ${u}. Work out the perimeter of the semicircle, including the straight edge. Give your answer correct to 1 decimal place.`,
      ...approx(value, 1, o),
      steps: [`Circumference of the full circle = π × ${diam} = ${fixed(PI * diam, 2)} ${u}`, `Curved edge = half of that = ${fixed((PI * diam) / 2, 2)} ${u}`, `Add the straight edge: ${fixed((PI * diam) / 2, 2)} + ${diam}`, `= ${showApprox(value, 1, o)}`],
      why: 'The perimeter of a semicircle is made of two parts: half the circumference of the full circle and the straight diameter.',
      mistakes: [`Leaving out the straight edge gives ${fixed((PI * diam) / 2, 1)} ${u}.`, `Not halving the circumference gives ${fixed(PI * diam + diam, 1)} ${u}.`],
      wrong: [(PI * diam) / 2, PI * diam + diam, PI * diam, (PI * diam) / 2 + diam / 2].map((x) => showApprox(x, 1, o)),
      verify: () => close(((value - diam) * 2) / PI, diam),
      params: { diameter: diam, find: 'semicircle-perimeter', value },
    }
  }
  const coef = rad * rad
  return {
    prompt: `The circumference of a circle is ${2 * rad}π ${u}. Work out the area of the circle. Give your answer in terms of π.`,
    ...piText(coef, `${u}²`),
    steps: [`Circumference = 2πr, so 2πr = ${2 * rad}π`, `r = ${2 * rad} ÷ 2 = ${rad} ${u}`, `Area = πr² = π × ${rad}²`, `= ${coef}π ${u}²`],
    why: 'The circumference gives the radius, and the radius gives the area. Keeping π as a symbol lets it cancel exactly in the first step.',
    mistakes: [`Using ${2 * rad} as the radius gives ${4 * rad * rad}π ${u}².`, `Halving the circumference to get the area gives ${rad}π ${u}².`],
    wrong: [`${4 * rad * rad}π ${u}²`, `${rad}π ${u}²`, `${2 * rad}π ${u}²`, `${coef * 2}π ${u}²`, `${coef + rad}π ${u}²`],
    verify: () => close(2 * PI * Math.sqrt(coef), 2 * rad * PI),
    params: { radius: rad, find: 'area-from-circumference', coef },
  }
}

/* ---------- volume of prisms ---------- */

const volumePrisms: Gen = (r, d) => {
  const o3: NumOpts = { unit: 'cm³' }
  if (d === 1) {
    const l = r.int(3, 15)
    const w = r.int(2, 10)
    const h = r.int(2, 9)
    const value = l * w * h
    return {
      prompt: `A cuboid is ${l} cm long, ${w} cm wide and ${h} cm high. Work out its volume.`,
      ...exact(value, o3),
      steps: [`Volume of a cuboid = length × width × height`, `${l} × ${w} = ${l * w}`, `${l * w} × ${h} = ${value} cm³`],
      why: 'Each layer of the cuboid holds length × width unit cubes, and there are as many layers as the height.',
      mistakes: [`Adding the three lengths gives ${l + w + h}.`, `Working out the surface area, ${2 * (l * w + l * h + w * h)}, instead of the volume.`],
      wrong: [l + w + h, 2 * (l * w + l * h + w * h), l * w, value * 2].map((x) => show(x, o3)),
      verify: () => {
        let cubes = 0
        for (let layer = 0; layer < h; layer++) for (let row = 0; row < w; row++) cubes += l
        return cubes === value
      },
      params: { shape: 'cuboid', l, w, h, value },
    }
  }
  if (d === 2) {
    if (r.bool()) {
      const b = r.int(3, 12)
      const h = r.int(2, 10)
      const len = r.int(5, 20)
      const value = (b * h * len) / 2
      return {
        prompt: `A prism has a triangular cross-section. The triangle has a base of ${b} cm and a perpendicular height of ${h} cm. The prism is ${len} cm long. Work out the volume of the prism.`,
        ...exact(value, o3),
        steps: [`Area of the cross-section = ½ × ${b} × ${h} = ${fmt((b * h) / 2)} cm²`, `Volume of a prism = area of cross-section × length`, `${fmt((b * h) / 2)} × ${len} = ${fmt(value)} cm³`],
        why: 'A prism has the same cross-section all the way along, so its volume is the area of that cross-section multiplied by the length.',
        mistakes: [`Forgetting to halve for the triangle gives ${b * h * len} cm³.`, `Giving the area of the cross-section, ${fmt((b * h) / 2)}, instead of the volume.`],
        wrong: [b * h * len, (b * h) / 2, (b + h) * len, value / 3].map((x) => show(Number(fmt(x, 2)), o3)),
        verify: () => close(value * 2, b * h * len) && close(value / len, (b * h) / 2),
        params: { shape: 'triangular-prism', b, h, len, value },
      }
    }
    const rad = r.int(2, 12)
    const h = r.int(3, 25)
    const value = PI * rad * rad * h
    return {
      prompt: `A cylinder has a radius of ${rad} cm and a height of ${h} cm. Work out its volume. Give your answer correct to 1 decimal place.`,
      ...approx(value, 1, o3),
      steps: [`Area of the circular cross-section = π × ${rad}² = ${rad * rad}π cm²`, `Volume = area of cross-section × height = ${rad * rad}π × ${h} = ${rad * rad * h}π`, `= ${showApprox(value, 1, o3)}`],
      why: 'A cylinder is a prism with a circular cross-section, so its volume is the area of the circle multiplied by the height.',
      mistakes: [`Using 2πr instead of πr² for the circle gives ${fixed(2 * PI * rad * h, 1)} cm³.`, `Squaring the height instead of the radius gives ${fixed(PI * rad * h * h, 1)} cm³.`],
      wrong: [2 * PI * rad * h, PI * rad * h * h, PI * rad * rad, PI * (2 * rad) ** 2 * h].map((x) => showApprox(x, 1, o3)),
      verify: () => close(value / (PI * rad * rad), h),
      params: { shape: 'cylinder', r: rad, h, value },
    }
  }
  if (r.bool()) {
    const rad = r.int(10, 40)
    const h = r.int(20, 90)
    const value = (PI * rad * rad * h) / 1000
    const o: NumOpts = { unit: 'litres' }
    return {
      prompt: `A water tank is a cylinder with a radius of ${rad} cm and a height of ${h} cm. 1 litre = 1000 cm³. Work out the capacity of the tank in litres. Give your answer correct to 1 decimal place.`,
      ...approx(value, 1, o),
      steps: [`Volume = π × r² × h = π × ${rad}² × ${h}`, `= ${fixed(PI * rad * rad * h, 1)} cm³`, `Convert to litres: ${fixed(PI * rad * rad * h, 1)} ÷ 1000`, `= ${showApprox(value, 1, o)}`],
      why: 'The capacity is the volume of the cylinder. It comes out in cm³, so it is divided by 1000 to change it to litres.',
      mistakes: [`Dividing by 100 instead of 1000 gives ${fixed((PI * rad * rad * h) / 100, 1)} litres.`, `Using 2πr instead of πr² gives ${fixed((2 * PI * rad * h) / 1000, 1)} litres.`],
      wrong: [(PI * rad * rad * h) / 100, (2 * PI * rad * h) / 1000, (PI * rad * h * h) / 1000, (PI * (2 * rad) ** 2 * h) / 1000].map((x) => showApprox(x, 1, o)),
      verify: () => close((value * 1000) / (PI * rad * rad), h),
      params: { shape: 'tank', r: rad, h, value },
    }
  }
  const l = r.int(4, 15)
  const w = r.int(2, 10)
  const h = r.int(2, 9)
  need(l !== w && w !== h)
  const vol = l * w * h
  const value = 2 * (l * w + l * h + w * h)
  const o2: NumOpts = { unit: 'cm²' }
  return {
    prompt: `A cuboid has a volume of ${vol} cm³. It is ${l} cm long and ${w} cm wide. Work out the total surface area of the cuboid.`,
    ...exact(value, o2),
    steps: [`Height = volume ÷ (length × width) = ${vol} ÷ ${l * w} = ${h} cm`, `The three different faces have areas ${l} × ${w} = ${l * w}, ${l} × ${h} = ${l * h} and ${w} × ${h} = ${w * h}`, `There are two of each: 2 × (${l * w} + ${l * h} + ${w * h})`, `= ${value} cm²`],
    why: 'The volume fixes the missing height. A cuboid has three pairs of identical rectangular faces, so the surface area is twice the sum of the three different face areas.',
    mistakes: [`Counting each face only once gives ${value / 2} cm².`, `Giving the height, ${h}, instead of the surface area.`],
    wrong: [value / 2, h, vol / l, 6 * l * w].map((x) => show(Number(fmt(x, 2)), o2)),
    verify: () => (vol / l / w) * l * w === vol && 2 * l * w + 2 * l * (vol / l / w) + 2 * w * (vol / l / w) === value,
    params: { shape: 'cuboid-reverse', vol, l, w, value },
  }
}

/* ---------- angles in polygons ---------- */

const POLYGONS: Record<number, string> = { 5: 'pentagon', 6: 'hexagon', 7: 'heptagon', 8: 'octagon', 9: 'nonagon', 10: 'decagon', 12: 'dodecagon' }
const REGULAR = [5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36, 40]
const triangulated = (n: number): number => {
  let total = 0
  for (let i = 0; i < n - 2; i++) total += 180
  return total
}

const article = (word: string): string => (/^[aeiou]/.test(word) ? 'an' : 'a')

const anglesPolygons: Gen = (r, d) => {
  const o: NumOpts = { unit: '°' }
  if (d === 1) {
    const k = r.int(0, 2)
    if (k === 0) {
      const a = r.int(25, 110)
      const b = r.int(20, 150 - a)
      const value = 180 - a - b
      return {
        prompt: `Two of the angles in a triangle are ${a}° and ${b}°. Work out the size of the third angle.`,
        ...exact(value, o),
        steps: [`The angles in a triangle add up to 180°`, `${a} + ${b} = ${a + b}`, `180 − ${a + b} = ${value}°`],
        why: 'The three angles of any triangle fit together to make a straight line, which is 180°.',
        mistakes: [`Subtracting from 360° instead of 180° gives ${360 - a - b}°.`, `Giving the sum of the two known angles, ${a + b}°.`],
        wrong: [360 - a - b, a + b, 180 - a, value + 10].map((x) => show(x, o)),
        verify: () => a + b + value === triangulated(3),
        params: { known: [a, b], n: 3, value },
      }
    }
    if (k === 1) {
      const a = r.int(60, 120)
      const b = r.int(50, 110)
      const c = r.int(40, 100)
      const value = 360 - a - b - c
      need(value >= 20)
      return {
        prompt: `Three of the angles in a quadrilateral are ${a}°, ${b}° and ${c}°. Work out the size of the fourth angle.`,
        ...exact(value, o),
        steps: [`The angles in a quadrilateral add up to 360°`, `${a} + ${b} + ${c} = ${a + b + c}`, `360 − ${a + b + c} = ${value}°`],
        why: 'Any quadrilateral splits into two triangles, so its angles add up to 2 × 180° = 360°.',
        mistakes: [`Subtracting from 180° instead of 360°.`, `Giving the sum of the three known angles, ${a + b + c}°.`],
        wrong: [Math.abs(180 - a - b - c) || 5, a + b + c, 540 - a - b - c, value + 10].map((x) => show(x, o)),
        verify: () => a + b + c + value === triangulated(4),
        params: { known: [a, b, c], n: 4, value },
      }
    }
    const n = r.pick([5, 6, 7, 8, 9, 10, 12])
    const value = (n - 2) * 180
    return {
      prompt: `Work out the sum of the interior angles of ${article(POLYGONS[n])} ${POLYGONS[n]} (a polygon with ${n} sides).`,
      ...exact(value, o),
      steps: [`A polygon with n sides splits into (n − 2) triangles`, `${n} − 2 = ${n - 2} triangles`, `${n - 2} × 180 = ${value}°`],
      why: 'Drawing every diagonal from one corner splits the polygon into triangles, two fewer than the number of sides, each with angles adding to 180°.',
      mistakes: [`Multiplying the number of sides by 180 gives ${n * 180}°.`, `Giving 360°, which is the sum of the exterior angles.`],
      wrong: [n * 180, 360, (n - 1) * 180, (n - 2) * 360].map((x) => show(x, o)),
      verify: () => triangulated(n) === value,
      params: { n, find: 'interior-sum', value },
    }
  }
  if (d === 2) {
    const n = r.pick(REGULAR)
    const interior = r.bool()
    const ext = 360 / n
    const value = interior ? 180 - ext : ext
    return {
      prompt: `Work out the size of each ${interior ? 'interior' : 'exterior'} angle of a regular polygon with ${n} sides.`,
      ...exact(value, o),
      steps: interior ? [`The exterior angles of any polygon add up to 360°`, `Each exterior angle = 360 ÷ ${n} = ${fmt(ext)}°`, `Interior angle = 180 − ${fmt(ext)} = ${fmt(value)}°`] : [`The exterior angles of any polygon add up to 360°`, `The polygon is regular, so all ${n} exterior angles are equal`, `360 ÷ ${n} = ${fmt(value)}°`],
      why: 'Walking once round any polygon turns you through 360° in total, so the exterior angles sum to 360°. An interior angle and its exterior angle lie on a straight line.',
      mistakes: [interior ? `Giving the exterior angle, ${fmt(ext)}°.` : `Giving the interior angle, ${fmt(180 - ext)}°.`, `Dividing 180 by the number of sides gives ${fmt(180 / n, 1)}°.`],
      wrong: [interior ? ext : 180 - ext, Number(fmt(180 / n, 1)), (n - 2) * 180, value + 10].map((x) => show(x, o)),
      verify: () => close(interior ? triangulated(n) / n : 180 - triangulated(n) / n, value),
      params: { n, find: interior ? 'interior' : 'exterior', value },
    }
  }
  if (r.bool()) {
    const n = r.pick(REGULAR)
    const interior = r.bool()
    const ext = 360 / n
    const given = interior ? 180 - ext : ext
    return {
      prompt: `Each ${interior ? 'interior' : 'exterior'} angle of a regular polygon is ${fmt(given)}°. Work out how many sides the polygon has.`,
      ...exact(n),
      steps: [...(interior ? [`Exterior angle = 180 − ${fmt(given)} = ${fmt(ext)}°`] : []), `The exterior angles add up to 360°`, `Number of sides = 360 ÷ ${fmt(ext)} = ${n}`],
      why: 'All the exterior angles of a regular polygon are equal and add up to 360°, so dividing 360° by one exterior angle counts the sides.',
      mistakes: [interior ? `Dividing 360 by the interior angle gives ${fmt(360 / given, 2)}.` : `Dividing 180 by the exterior angle gives ${fmt(180 / given, 2)}.`, `Giving the exterior angle instead of the number of sides.`],
      wrong: [fmt(interior ? 360 / given : 180 / given, 2), fmt(ext), fmt(n + 1), fmt(n - 2), fmt(n * 2)],
      verify: () => close(n * ext, 360) && close(triangulated(n) / n, 180 - ext),
      params: { n, find: 'sides', given },
    }
  }
  const n = r.pick([5, 6])
  const total = (n - 2) * 180
  const known = Array.from({ length: n - 1 }, () => r.int(85, 150))
  const value = total - known.reduce((s, x) => s + x, 0)
  need(value >= 40 && value <= 170)
  return {
    prompt: `${n - 1} of the interior angles of ${article(POLYGONS[n])} ${POLYGONS[n]} are ${known.slice(0, -1).map((x) => `${x}°`).join(', ')} and ${known[n - 2]}°. Work out the size of the remaining interior angle.`,
    ...exact(value, o),
    steps: [`Sum of the interior angles of ${article(POLYGONS[n])} ${POLYGONS[n]} = (${n} − 2) × 180 = ${total}°`, `Sum of the known angles = ${known.join(' + ')} = ${total - value}°`, `Remaining angle = ${total} − ${total - value} = ${value}°`],
    why: 'The interior angles of a polygon with n sides always add up to (n − 2) × 180°, so the missing angle is whatever is left.',
    mistakes: [`Using 360° as the total gives ${fmt(360 - (total - value))}°.`, `Using ${n} × 180 = ${n * 180}° as the total gives ${n * 180 - (total - value)}°.`],
    wrong: [Math.abs(360 - (total - value)), n * 180 - (total - value), value + 180 > 360 ? value - 20 : value + 180, value + 10].map((x) => show(x, o)),
    verify: () => known.reduce((s, x) => s + x, 0) + value === triangulated(n),
    params: { known, n, value },
  }
}

/* ---------- Pythagoras ---------- */

const TRIPLES: [number, number, number][] = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41]]

const pythagoras: Gen = (r, d) => {
  const u = r.pick(['cm', 'm', 'mm'])
  const o: NumOpts = { unit: u }
  if (d === 1) {
    if (r.bool()) {
      const [a0, b0, c0] = r.pick(TRIPLES)
      const k = r.int(1, 4)
      need(c0 * k <= 60)
      const [a, b, c] = [a0 * k, b0 * k, c0 * k]
      return {
        prompt: `A right-angled triangle has shorter sides of ${a} ${u} and ${b} ${u}. Work out the length of the hypotenuse.`,
        ...exact(c, o),
        steps: [`Pythagoras: c² = a² + b²`, `c² = ${a}² + ${b}² = ${a * a} + ${b * b} = ${a * a + b * b}`, `c = √${a * a + b * b} = ${c} ${u}`],
        why: 'In a right-angled triangle the square on the hypotenuse equals the sum of the squares on the other two sides.',
        mistakes: [`Adding the sides without squaring gives ${a + b} ${u}.`, `Forgetting to square root gives ${a * a + b * b} ${u}.`],
        wrong: [a + b, a * a + b * b, b - a, c + 1].map((x) => show(x, o)),
        verify: () => a * a + b * b === c * c,
        params: { a, b, find: 'hypotenuse', value: c },
      }
    }
    const a = r.int(3, 15)
    const b = r.int(4, 20)
    need(!Number.isInteger(Math.sqrt(a * a + b * b)) && a !== b)
    const value = Math.sqrt(a * a + b * b)
    return {
      prompt: `A right-angled triangle has shorter sides of ${a} ${u} and ${b} ${u}. Work out the length of the hypotenuse. Give your answer correct to 1 decimal place.`,
      ...approx(value, 1, o),
      steps: [`Pythagoras: c² = a² + b²`, `c² = ${a}² + ${b}² = ${a * a} + ${b * b} = ${a * a + b * b}`, `c = √${a * a + b * b} = ${showApprox(value, 1, o)}`],
      why: 'In a right-angled triangle the square on the hypotenuse equals the sum of the squares on the other two sides.',
      mistakes: [`Adding the sides without squaring gives ${a + b} ${u}.`, `Forgetting to square root gives ${a * a + b * b} ${u}.`],
      wrong: [a + b, a * a + b * b, Math.sqrt(Math.abs(b * b - a * a)), value + 1].map((x) => showApprox(x, 1, o)),
      verify: () => close(value * value, a * a + b * b) && value > Math.max(a, b) && value < a + b,
      params: { a, b, find: 'hypotenuse', value },
    }
  }
  if (d === 2) {
    const a = r.int(3, 18)
    const c = a + r.int(2, 12)
    const value = Math.sqrt(c * c - a * a)
    return {
      prompt: `A right-angled triangle has a hypotenuse of ${c} ${u}. One of the shorter sides is ${a} ${u}. Work out the length of the other shorter side. Give your answer correct to 1 decimal place.`,
      ...approx(value, 1, o),
      steps: [`Pythagoras: a² + b² = c², so b² = c² − a²`, `b² = ${c}² − ${a}² = ${c * c} − ${a * a} = ${c * c - a * a}`, `b = √${c * c - a * a} = ${showApprox(value, 1, o)}`],
      why: 'The hypotenuse is the longest side, so to find a shorter side the known square is subtracted from the square of the hypotenuse.',
      mistakes: [`Adding the squares, as if finding the hypotenuse, gives ${fixed(Math.sqrt(c * c + a * a), 1)} ${u}.`, `Subtracting the lengths without squaring gives ${c - a} ${u}.`],
      wrong: [Math.sqrt(c * c + a * a), c - a, c * c - a * a, value + 1].map((x) => showApprox(x, 1, o)),
      verify: () => close(value * value + a * a, c * c) && value < c,
      params: { a, c, find: 'short', value },
    }
  }
  const k = r.int(0, 2)
  if (k === 0) {
    const L = r.int(30, 80) / 10
    const foot = r.int(8, 25) / 10
    need(foot < L - 1)
    const value = Math.sqrt(L * L - foot * foot)
    const om: NumOpts = { unit: 'm' }
    return {
      prompt: `A ladder ${fmt(L)} m long leans against a vertical wall. The foot of the ladder is on horizontal ground, ${fmt(foot)} m from the wall. Work out how far up the wall the ladder reaches. Give your answer correct to 2 decimal places.`,
      ...approx(value, 2, om),
      steps: [`The ladder, the wall and the ground make a right-angled triangle with the ladder as the hypotenuse`, `height² = ${fmt(L)}² − ${fmt(foot)}² = ${fmt(L * L)} − ${fmt(foot * foot)} = ${fmt(L * L - foot * foot)}`, `height = √${fmt(L * L - foot * foot)} = ${showApprox(value, 2, om)}`],
      why: 'The wall is vertical and the ground horizontal, so they meet at a right angle. The ladder is opposite that right angle, which makes it the hypotenuse.',
      mistakes: [`Treating the ladder as a shorter side and adding the squares gives ${fixed(Math.sqrt(L * L + foot * foot), 2)} m.`, `Subtracting the lengths without squaring gives ${fmt(L - foot)} m.`],
      wrong: [Math.sqrt(L * L + foot * foot), L - foot, L * L - foot * foot, value + 0.5].map((x) => showApprox(x, 2, om)),
      verify: () => close(Math.hypot(value, foot), L),
      params: { a: foot, c: L, find: 'short', value },
    }
  }
  if (k === 1) {
    const x1 = r.int(-8, 4)
    const y1 = r.int(-8, 4)
    const dx = r.int(2, 12)
    const dy = r.int(2, 12)
    need(!Number.isInteger(Math.sqrt(dx * dx + dy * dy)))
    const [x2, y2] = [x1 + dx, y1 + (r.bool() ? dy : -dy)]
    const value = Math.sqrt(dx * dx + dy * dy)
    return {
      prompt: `Point A has coordinates ${point(x1, y1)} and point B has coordinates ${point(x2, y2)}. Work out the length of the line segment AB. Give your answer correct to 1 decimal place.`,
      ...approx(value, 1),
      steps: [`Horizontal distance = ${fmt(x2)} − ${br(x1)} = ${dx}`, `Vertical distance = ${fmt(Math.abs(y2 - y1))} (the difference between ${fmt(y1)} and ${fmt(y2)})`, `AB² = ${dx}² + ${dy}² = ${dx * dx + dy * dy}`, `AB = √${dx * dx + dy * dy} = ${fixed(value, 1)}`],
      why: 'The horizontal and vertical distances between the points are the two shorter sides of a right-angled triangle whose hypotenuse is AB.',
      mistakes: [`Adding the horizontal and vertical distances gives ${dx + dy}.`, `Adding the coordinates instead of finding the differences.`],
      wrong: [dx + dy, dx * dx + dy * dy, Math.sqrt(Math.abs(dx * dx - dy * dy)) || 1, value + 1].map((x) => showApprox(x, 1)),
      verify: () => close(dist([x1, y1], [x2, y2]), value),
      params: { p1: [x1, y1], p2: [x2, y2], find: 'distance', value },
    }
  }
  const l = r.int(6, 30)
  const w = r.int(3, 20)
  need(l > w && !Number.isInteger(Math.sqrt(l * l + w * w)))
  const value = Math.sqrt(l * l + w * w)
  return {
    prompt: `A rectangular field is ${l} m long and ${w} m wide. A straight path runs from one corner to the opposite corner. Work out the length of the path. Give your answer correct to 1 decimal place.`,
    ...approx(value, 1, { unit: 'm' }),
    steps: [`The path is the diagonal, which is the hypotenuse of a right-angled triangle with sides ${l} m and ${w} m`, `diagonal² = ${l}² + ${w}² = ${l * l} + ${w * w} = ${l * l + w * w}`, `diagonal = √${l * l + w * w} = ${fixed(value, 1)} m`],
    why: 'The corners of a rectangle are right angles, so the diagonal and two sides make a right-angled triangle.',
    mistakes: [`Walking along two sides instead gives ${l + w} m.`, `Forgetting to square root gives ${l * l + w * w} m.`],
    wrong: [l + w, l * l + w * w, Math.sqrt(l * l - w * w), value + 2].map((x) => showApprox(x, 1, { unit: 'm' })),
    verify: () => close(dist([0, 0], [l, w]), value),
    params: { a: l, b: w, find: 'hypotenuse', value },
  }
}

/* ---------- right-angle trigonometry ---------- */

type Ratio = 'sin' | 'cos' | 'tan'
const TRIG: Record<Ratio, { fn: (x: number) => number; inv: (x: number) => number; top: string; bottom: string }> = {
  sin: { fn: Math.sin, inv: Math.asin, top: 'opposite', bottom: 'hypotenuse' },
  cos: { fn: Math.cos, inv: Math.acos, top: 'adjacent', bottom: 'hypotenuse' },
  tan: { fn: Math.tan, inv: Math.atan, top: 'opposite', bottom: 'adjacent' },
}
const sideName = (s: string): string => (s === 'hypotenuse' ? 'hypotenuse' : `side ${s === 'opposite' ? 'opposite' : 'adjacent to'} the angle`)

const trigonometry: Gen = (r, d, tier) => {
  const u = r.pick(['cm', 'm'])
  const o: NumOpts = { unit: u }
  const ao: NumOpts = { unit: '°' }
  const theta = r.int(20, 70)
  const ratio = r.pick(['sin', 'cos', 'tan'] as const)
  const t = TRIG[ratio]
  if (d === 1) {
    const known = r.int(4, 25)
    const value = known * t.fn(deg(theta))
    const others = (['sin', 'cos', 'tan'] as const).filter((x) => x !== ratio)
    return {
      prompt: `A right-angled triangle has an angle of ${theta}°. The ${sideName(t.bottom)} is ${known} ${u} long. Work out the length of the ${sideName(t.top)}. Give your answer correct to 1 decimal place.`,
      ...approx(value, 1, o),
      steps: [`The sides involved are the ${t.top} and the ${t.bottom}, so use ${ratio}`, `${ratio} ${theta}° = ${t.top} ÷ ${known}`, `${t.top} = ${known} × ${ratio} ${theta}° = ${showApprox(value, 1, o)}`],
      why: `In a right-angled triangle the ratio ${t.top} ÷ ${t.bottom} is the same for every triangle with that angle, and it is called ${ratio}.`,
      mistakes: [`Using ${others[0]} instead of ${ratio} gives ${fixed(known * TRIG[others[0]].fn(deg(theta)), 1)} ${u}.`, `Dividing by ${ratio} ${theta}° instead of multiplying gives ${fixed(known / t.fn(deg(theta)), 1)} ${u}.`],
      wrong: [known * TRIG[others[0]].fn(deg(theta)), known / t.fn(deg(theta)), known * TRIG[others[1]].fn(deg(theta)), value + 1].map((x) => showApprox(x, 1, o)),
      verify: () => close(toDeg(t.inv(value / known)), theta),
      params: { ratio, angle: theta, known, find: 'side', value },
    }
  }
  if (d === 2) {
    if (r.bool()) {
      const bottom = r.int(5, 25)
      const top = ratio === 'tan' ? r.int(3, 25) : r.int(2, bottom - 1)
      const value = toDeg(t.inv(top / bottom))
      need(value >= 8 && value <= 82)
      return {
        prompt: `In a right-angled triangle, the ${sideName(t.top).replace('the angle', 'angle x')} is ${top} ${u} and the ${sideName(t.bottom).replace('the angle', 'angle x')} is ${bottom} ${u}. Work out the size of angle x. Give your answer correct to 1 decimal place.`,
        ...approx(value, 1, ao),
        steps: [`The sides given are the ${t.top} and the ${t.bottom}, so use ${ratio}`, `${ratio} x = ${top} ÷ ${bottom}`, `x = ${ratio}⁻¹(${top} ÷ ${bottom}) = ${showApprox(value, 1, ao)}`],
        why: `The ratio of the two sides fixes the angle. The inverse function ${ratio}⁻¹ turns the ratio back into the angle.`,
        mistakes: [`Using ${ratio} instead of ${ratio}⁻¹ gives a number that is not an angle.`, ratio === 'tan' ? `Dividing the sides the wrong way round gives ${fixed(toDeg(Math.atan(bottom / top)), 1)}°.` : `Using the wrong ratio, such as ${ratio === 'sin' ? 'cos' : 'sin'}⁻¹, gives ${fixed(toDeg((ratio === 'sin' ? Math.acos : Math.asin)(top / bottom)), 1)}°.`],
        wrong: [ratio === 'tan' ? toDeg(Math.atan(bottom / top)) : toDeg((ratio === 'sin' ? Math.acos : Math.asin)(top / bottom)), toDeg(Math.atan(top / bottom)) === value ? value + 5 : toDeg(Math.atan(top / bottom)), (top / bottom) * 90, value + 10].map((x) => showApprox(x, 1, ao)),
        verify: () => close(bottom * t.fn(deg(value)), top),
        params: { ratio, top, bottom, find: 'angle', value },
      }
    }
    const top = r.int(4, 25)
    const value = top / t.fn(deg(theta))
    return {
      prompt: `A right-angled triangle has an angle of ${theta}°. The ${sideName(t.top)} is ${top} ${u} long. Work out the length of the ${sideName(t.bottom)}. Give your answer correct to 1 decimal place.`,
      ...approx(value, 1, o),
      steps: [`The sides involved are the ${t.top} and the ${t.bottom}, so use ${ratio}`, `${ratio} ${theta}° = ${top} ÷ ${t.bottom}`, `${t.bottom} = ${top} ÷ ${ratio} ${theta}° = ${showApprox(value, 1, o)}`],
      why: `${ratio} is ${t.top} ÷ ${t.bottom}. The unknown is on the bottom of the fraction, so rearranging gives a division by ${ratio} ${theta}°.`,
      mistakes: [`Multiplying by ${ratio} ${theta}° instead of dividing gives ${fixed(top * t.fn(deg(theta)), 1)} ${u}.`, `Choosing the wrong ratio for the two sides involved.`],
      wrong: [top * t.fn(deg(theta)), top / TRIG[ratio === 'sin' ? 'cos' : 'sin'].fn(deg(theta)), top * TRIG[ratio === 'tan' ? 'sin' : 'tan'].fn(deg(theta)), value + 1].map((x) => showApprox(x, 1, o)),
      verify: () => close(toDeg(t.inv(top / value)), theta),
      params: { ratio, angle: theta, known: top, find: 'bottom', value },
    }
  }
  const k = tier === 'foundation' ? r.int(0, 1) : r.int(1, 2)
  if (k === 0) {
    const L = r.int(30, 80) / 10
    const foot = r.int(8, 30) / 10
    need(foot < L - 0.8)
    const value = toDeg(Math.acos(foot / L))
    return {
      prompt: `A ladder ${fmt(L)} m long leans against a vertical wall. The foot of the ladder is on horizontal ground, ${fmt(foot)} m from the wall. Work out the angle between the ladder and the ground. Give your answer correct to 1 decimal place.`,
      ...approx(value, 1, ao),
      steps: [`The ladder is the hypotenuse and the ground distance is adjacent to the angle, so use cos`, `cos x = ${fmt(foot)} ÷ ${fmt(L)}`, `x = cos⁻¹(${fmt(foot)} ÷ ${fmt(L)}) = ${showApprox(value, 1, ao)}`],
      why: 'The wall and the ground meet at a right angle, so the ladder is the hypotenuse. The distance along the ground is next to the angle, which makes it the adjacent side.',
      mistakes: [`Using sin⁻¹ instead of cos⁻¹ gives ${fixed(toDeg(Math.asin(foot / L)), 1)}°, the angle at the top of the ladder.`, `Using tan⁻¹ with the two given lengths gives ${fixed(toDeg(Math.atan(foot / L)), 1)}°.`],
      wrong: [toDeg(Math.asin(foot / L)), toDeg(Math.atan(foot / L)), toDeg(Math.atan(L / foot)), value - 10].map((x) => showApprox(x, 1, ao)),
      verify: () => close(L * Math.cos(deg(value)), foot),
      params: { ratio: 'cos', top: foot, bottom: L, find: 'angle', value },
    }
  }
  const D = r.int(15, 80)
  const eye = r.pick([1.5, 1.6, 1.7, 1.8])
  const om: NumOpts = { unit: 'm' }
  const rise = D * Math.tan(deg(theta))
  if (k === 1) {
    const value = rise + eye
    return {
      prompt: `A surveyor stands on horizontal ground ${D} m from the base of a vertical tower. The surveyor's eyes are ${fmt(eye)} m above the ground. The angle of elevation from the surveyor's eyes to the top of the tower is ${theta}°. Work out the height of the tower. Give your answer correct to 1 decimal place.`,
      ...approx(value, 1, om),
      steps: [`The height above eye level is opposite the angle and the ${D} m is adjacent, so use tan`, `Height above eye level = ${D} × tan ${theta}° = ${fixed(rise, 2)} m`, `Add the eye height: ${fixed(rise, 2)} + ${fmt(eye)}`, `= ${showApprox(value, 1, om)}`],
      why: 'The angle of elevation is measured up from the horizontal at eye level, so trigonometry gives only the part of the tower above eye level. The eye height is added on.',
      mistakes: [`Forgetting to add the eye height gives ${fixed(rise, 1)} m.`, `Using sin instead of tan gives ${fixed(D * Math.sin(deg(theta)) + eye, 1)} m.`],
      wrong: [rise, D * Math.sin(deg(theta)) + eye, D / Math.tan(deg(theta)) + eye, rise - eye].map((x) => showApprox(x, 1, om)),
      verify: () => close(toDeg(Math.atan((value - eye) / D)), theta),
      params: { ratio: 'tan', angle: theta, known: D, eye, find: 'height', value },
    }
  }
  const closer = r.int(5, D - 8)
  const value = toDeg(Math.atan(rise / (D - closer)))
  need(value < 85)
  return {
    prompt: `Point A is on horizontal ground, ${D} m from the base of a vertical mast. The angle of elevation of the top of the mast from A is ${theta}°. Point B is on the ground between A and the mast, ${closer} m from A. Work out the angle of elevation of the top of the mast from B. Give your answer correct to 1 decimal place.`,
    ...approx(value, 1, ao),
    steps: [`Height of the mast = ${D} × tan ${theta}° = ${fixed(rise, 2)} m`, `Distance from B to the mast = ${D} − ${closer} = ${D - closer} m`, `tan x = ${fixed(rise, 2)} ÷ ${D - closer}`, `x = tan⁻¹(${fixed(rise, 2)} ÷ ${D - closer}) = ${showApprox(value, 1, ao)}`],
    why: 'The mast height links the two right-angled triangles. It is found from A with tan, then used with the shorter distance from B to find the new angle with tan⁻¹.',
    mistakes: [`Rounding the height too early, which changes the final angle.`, `Using the distance ${closer} m instead of ${D - closer} m gives ${fixed(toDeg(Math.atan(rise / closer)), 1)}°.`],
    wrong: [toDeg(Math.atan(rise / closer)), toDeg(Math.atan(rise / (D + closer))), (theta * D) / (D - closer), value + 8].map((x) => showApprox(x, 1, ao)),
    verify: () => close((D - closer) * Math.tan(deg(value)), D * Math.tan(deg(theta))),
    params: { ratio: 'tan', angle: theta, known: D, closer, find: 'second-angle', value },
  }
}

/* ---------- sine rule, cosine rule, ½ab sin C (Higher) ---------- */

const sineCosineRule: Gen = (r, d) => {
  const o: NumOpts = { unit: 'cm' }
  const ao: NumOpts = { unit: '°' }
  const b = r.int(4, 20)
  const c = r.int(4, 20)
  const A = r.int(25, 140)
  // Triangle ABC with A at the origin, AB = c along the x-axis, AC = b.
  const ptB: P2 = [c, 0]
  const ptC: P2 = [b * Math.cos(deg(A)), b * Math.sin(deg(A))]
  const a = dist(ptB, ptC)
  if (d === 1) {
    const value = 0.5 * b * c * Math.sin(deg(A))
    const o2: NumOpts = { unit: 'cm²' }
    return {
      prompt: `In triangle ABC, AB = ${c} cm, AC = ${b} cm and angle BAC = ${A}°. Work out the area of the triangle. Give your answer correct to 1 decimal place.`,
      ...approx(value, 1, o2),
      steps: [`Two sides and the angle between them are known, so use Area = ½ab sin C`, `Area = ½ × ${c} × ${b} × sin ${A}°`, `= ${showApprox(value, 1, o2)}`],
      why: 'One side times the sine of the included angle gives the perpendicular height onto the other side, so ½ab sin C is the same as ½ × base × height.',
      mistakes: [`Leaving out sin ${A}° gives ${fmt(0.5 * b * c)} cm², which is only right for a right angle.`, `Forgetting the ½ gives ${fixed(b * c * Math.sin(deg(A)), 1)} cm².`],
      wrong: [0.5 * b * c, b * c * Math.sin(deg(A)), Math.abs(0.5 * b * c * Math.cos(deg(A))), value + 3].filter((x) => x >= 0.05).map((x) => showApprox(x, 1, o2)),
      verify: () => close(shoelace([[0, 0], ptB, ptC]), value),
      params: { AB: c, AC: b, angleA: A, find: 'area', value },
    }
  }
  if (d === 2) {
    if (r.bool()) {
      return {
        prompt: `In triangle ABC, AB = ${c} cm, AC = ${b} cm and angle BAC = ${A}°. Work out the length of BC. Give your answer correct to 1 decimal place.`,
        ...approx(a, 1, o),
        steps: [`Two sides and the angle between them are known, so use the cosine rule`, `BC² = ${c}² + ${b}² − 2 × ${c} × ${b} × cos ${A}°`, `BC² = ${fixed(a * a, 2)}`, `BC = ${showApprox(a, 1, o)}`],
        why: 'The cosine rule is Pythagoras with a correction term, −2bc cos A, for the angle not being 90°.',
        mistakes: [`Working out (${c}² + ${b}² − 2 × ${c} × ${b}) × cos ${A}° by subtracting before multiplying by the cosine.`, `Forgetting to square root gives ${fixed(a * a, 1)} cm.`],
        wrong: [Math.sqrt(Math.abs((c * c + b * b - 2 * c * b) * Math.cos(deg(A)))) || 1, a * a, Math.sqrt(c * c + b * b), Math.sqrt(c * c + b * b + 2 * b * c * Math.cos(deg(A)))].map((x) => showApprox(x, 1, o)),
        verify: () => close(a * a, b * b + c * c - 2 * b * c * Math.cos(deg(A))),
        params: { AB: c, AC: b, angleA: A, find: 'BC', value: a },
      }
    }
    const angB = r.int(25, 80)
    const angC = r.int(25, 80)
    const angA = 180 - angB - angC
    const AB = r.int(5, 25)
    const value = (AB * Math.sin(deg(angB))) / Math.sin(deg(angC))
    return {
      prompt: `In triangle ABC, angle ABC = ${angB}°, angle ACB = ${angC}° and AB = ${AB} cm. Work out the length of AC. Give your answer correct to 1 decimal place.`,
      ...approx(value, 1, o),
      steps: [`A side and the angle opposite it are known (AB and angle ACB), so use the sine rule`, `AC ÷ sin ${angB}° = ${AB} ÷ sin ${angC}°`, `AC = ${AB} × sin ${angB}° ÷ sin ${angC}°`, `= ${showApprox(value, 1, o)}`],
      why: 'In any triangle each side divided by the sine of its opposite angle gives the same value, so a known side and angle pair unlocks another side.',
      mistakes: [`Pairing a side with the wrong angle gives ${fixed((AB * Math.sin(deg(angC))) / Math.sin(deg(angB)), 1)} cm.`, `Using angle BAC (${angA}°) instead of the angle opposite AC.`],
      wrong: [(AB * Math.sin(deg(angC))) / Math.sin(deg(angB)), (AB * Math.sin(deg(angA))) / Math.sin(deg(angC)), AB * Math.sin(deg(angB)), value + 2].map((x) => showApprox(x, 1, o)),
      verify: () => {
        // Rebuild the triangle from AB and AC and check the angle at B.
        const C2: P2 = [value * Math.cos(deg(angA)), value * Math.sin(deg(angA))]
        const B2: P2 = [AB, 0]
        const angleAtB = toDeg(Math.acos(((0 - B2[0]) * (C2[0] - B2[0]) + (0 - B2[1]) * (C2[1] - B2[1])) / (AB * dist(B2, C2))))
        return close(angleAtB, angB, 1e-7)
      },
      params: { angleB: angB, angleC: angC, AB, find: 'AC', value },
    }
  }
  if (r.bool()) {
    const a3 = r.int(5, 20)
    need(a3 < b + c - 1 && b < a3 + c - 1 && c < a3 + b - 1)
    const value = toDeg(Math.acos((b * b + c * c - a3 * a3) / (2 * b * c)))
    return {
      prompt: `In triangle ABC, AB = ${c} cm, AC = ${b} cm and BC = ${a3} cm. Work out the size of angle BAC. Give your answer correct to 1 decimal place.`,
      ...approx(value, 1, ao),
      steps: [`All three sides are known, so use the cosine rule rearranged for the angle`, `cos A = (${b}² + ${c}² − ${a3}²) ÷ (2 × ${b} × ${c})`, `cos A = ${fmt(b * b + c * c - a3 * a3)} ÷ ${2 * b * c}`, `A = cos⁻¹(${fmt((b * b + c * c - a3 * a3) / (2 * b * c), 4)}) = ${showApprox(value, 1, ao)}`],
      why: 'Three sides fix a triangle completely. The cosine rule links the three sides to one angle, and the side opposite the wanted angle is the one that is subtracted.',
      mistakes: [`Subtracting the wrong side's square, which finds a different angle of the triangle.`, `Dividing only part of the top by 2bc.`],
      wrong: [toDeg(Math.acos((a3 * a3 + c * c - b * b) / (2 * a3 * c))), toDeg(Math.acos((a3 * a3 + b * b - c * c) / (2 * a3 * b))), 180 - value, value + 10].map((x) => showApprox(x, 1, ao)),
      verify: () => close(dist([c, 0], [b * Math.cos(deg(value)), b * Math.sin(deg(value))]), a3),
      params: { AB: c, AC: b, BC: a3, find: 'angleA', value },
    }
  }
  const angC = r.int(30, 80)
  const AB = r.int(8, 25)
  const AC = r.int(4, AB - 1)
  const value = toDeg(Math.asin((AC * Math.sin(deg(angC))) / AB))
  return {
    prompt: `In triangle ABC, AB = ${AB} cm, AC = ${AC} cm and angle ACB = ${angC}°. Work out the size of angle ABC. Give your answer correct to 1 decimal place.`,
    ...approx(value, 1, ao),
    steps: [`AB and its opposite angle ACB are known, so use the sine rule`, `sin B ÷ ${AC} = sin ${angC}° ÷ ${AB}`, `sin B = ${AC} × sin ${angC}° ÷ ${AB} = ${fmt((AC * Math.sin(deg(angC))) / AB, 4)}`, `B = sin⁻¹(${fmt((AC * Math.sin(deg(angC))) / AB, 4)}) = ${showApprox(value, 1, ao)}`],
    why: 'The sine rule pairs each side with its opposite angle. Because AC is shorter than AB, angle ABC must be smaller than angle ACB, so it is the acute value.',
    mistakes: [`Pairing the sides the wrong way round gives sin B = ${AB} × sin ${angC}° ÷ ${AC}.`, `Stopping at sin B = ${fmt((AC * Math.sin(deg(angC))) / AB, 4)} without using sin⁻¹.`],
    wrong: [180 - value - angC, 180 - value, (angC * AC) / AB, value + 10].map((x) => showApprox(x, 1, ao)),
    verify: () => close(AC / Math.sin(deg(value)), AB / Math.sin(deg(angC))) && value < angC,
    params: { AB, AC, angleC: angC, find: 'angleB', value },
  }
}

/* ---------- spheres and cones (Higher) ---------- */

const spheresCones: Gen = (r, d) => {
  const o3: NumOpts = { unit: 'cm³' }
  const o2: NumOpts = { unit: 'cm²' }
  const rad = r.int(2, 15)
  if (d === 1) {
    if (r.bool()) {
      const value = (4 / 3) * PI * rad ** 3
      return {
        prompt: `A sphere has a radius of ${rad} cm. The volume of a sphere is 4/3 × π × r³. Work out the volume of the sphere. Give your answer correct to 1 decimal place.`,
        ...approx(value, 1, o3),
        steps: [`Volume = 4/3 × π × ${rad}³`, `${rad}³ = ${rad ** 3}`, `4/3 × π × ${rad ** 3} = ${showApprox(value, 1, o3)}`],
        why: 'The formula uses the cube of the radius because volume is three-dimensional.',
        mistakes: [`Squaring the radius instead of cubing gives ${fixed((4 / 3) * PI * rad ** 2, 1)} cm³.`, `Multiplying the radius by 3 instead of cubing gives ${fixed((4 / 3) * PI * rad * 3, 1)} cm³.`],
        wrong: [(4 / 3) * PI * rad ** 2, (4 / 3) * PI * rad * 3, 4 * PI * rad ** 3, (3 / 4) * PI * rad ** 3].map((x) => showApprox(x, 1, o3)),
        verify: () => close(Math.cbrt((3 * value) / (4 * PI)), rad),
        params: { shape: 'sphere', r: rad, find: 'volume', value },
      }
    }
    const value = 4 * PI * rad * rad
    return {
      prompt: `A sphere has a radius of ${rad} cm. The surface area of a sphere is 4 × π × r². Work out the surface area of the sphere. Give your answer correct to 1 decimal place.`,
      ...approx(value, 1, o2),
      steps: [`Surface area = 4 × π × ${rad}²`, `${rad}² = ${rad * rad}`, `4 × π × ${rad * rad} = ${showApprox(value, 1, o2)}`],
      why: 'The surface of a sphere has exactly four times the area of a circle with the same radius.',
      mistakes: [`Squaring 4πr instead of just r gives ${fixed((4 * PI * rad) ** 2, 1)} cm².`, `Using the area of a circle, πr², gives ${fixed(PI * rad * rad, 1)} cm².`],
      wrong: [(4 * PI * rad) ** 2, PI * rad * rad, 4 * PI * rad, (4 / 3) * PI * rad ** 3].map((x) => showApprox(x, 1, o2)),
      verify: () => close(Math.sqrt(value / (4 * PI)), rad),
      params: { shape: 'sphere', r: rad, find: 'surface', value },
    }
  }
  if (d === 2) {
    if (r.bool()) {
      const h = r.int(3, 25)
      const value = (PI * rad * rad * h) / 3
      return {
        prompt: `A cone has a base radius of ${rad} cm and a perpendicular height of ${h} cm. The volume of a cone is 1/3 × π × r² × h. Work out the volume of the cone. Give your answer correct to 1 decimal place.`,
        ...approx(value, 1, o3),
        steps: [`Volume = 1/3 × π × ${rad}² × ${h}`, `${rad}² × ${h} = ${rad * rad * h}`, `1/3 × π × ${rad * rad * h} = ${showApprox(value, 1, o3)}`],
        why: 'A cone has one third of the volume of the cylinder with the same base and height.',
        mistakes: [`Forgetting the 1/3 gives the volume of a cylinder, ${fixed(PI * rad * rad * h, 1)} cm³.`, `Squaring the height instead of the radius gives ${fixed((PI * rad * h * h) / 3, 1)} cm³.`],
        wrong: [PI * rad * rad * h, (PI * rad * h * h) / 3, (PI * rad * h) / 3, (2 * PI * rad * h) / 3].map((x) => showApprox(x, 1, o3)),
        verify: () => close(3 * value, PI * rad * rad * h) && close((3 * value) / (PI * rad * rad), h),
        params: { shape: 'cone', r: rad, h, find: 'volume', value },
      }
    }
    const value = (2 / 3) * PI * rad ** 3
    return {
      prompt: `A solid hemisphere has a radius of ${rad} cm. The volume of a sphere is 4/3 × π × r³. Work out the volume of the hemisphere. Give your answer correct to 1 decimal place.`,
      ...approx(value, 1, o3),
      steps: [`Volume of the full sphere = 4/3 × π × ${rad}³ = ${fixed((4 / 3) * PI * rad ** 3, 2)} cm³`, `A hemisphere is half a sphere: ${fixed((4 / 3) * PI * rad ** 3, 2)} ÷ 2`, `= ${showApprox(value, 1, o3)}`],
      why: 'A hemisphere is exactly half of a sphere, so its volume is half of 4/3 πr³.',
      mistakes: [`Giving the volume of the whole sphere, ${fixed((4 / 3) * PI * rad ** 3, 1)} cm³.`, `Halving the radius before cubing gives ${fixed((4 / 3) * PI * (rad / 2) ** 3, 1)} cm³.`],
      wrong: [(4 / 3) * PI * rad ** 3, (4 / 3) * PI * (rad / 2) ** 3, (2 / 3) * PI * rad ** 2, 2 * PI * rad ** 3].map((x) => showApprox(x, 1, o3)),
      verify: () => close(Math.cbrt((3 * (2 * value)) / (4 * PI)), rad),
      params: { shape: 'hemisphere', r: rad, find: 'volume', value },
    }
  }
  if (r.bool()) {
    const [r0, h0, l0] = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10], [9, 12, 15], [7, 24, 25]] as const)
    const k = r.int(1, 2)
    const [cr, ch, cl] = [r0 * k, h0 * k, l0 * k]
    const value = PI * cr * cl + PI * cr * cr
    return {
      prompt: `A solid cone has a base radius of ${cr} cm and a perpendicular height of ${ch} cm. The curved surface area of a cone is π × r × l, where l is the slant height. Work out the total surface area of the cone. Give your answer correct to 1 decimal place.`,
      ...approx(value, 1, o2),
      steps: [`The radius, height and slant height make a right-angled triangle: l² = ${cr}² + ${ch}² = ${cr * cr + ch * ch}`, `l = √${cr * cr + ch * ch} = ${cl} cm`, `Curved surface = π × ${cr} × ${cl} = ${cr * cl}π`, `Base = π × ${cr}² = ${cr * cr}π`, `Total = ${cr * cl}π + ${cr * cr}π = ${cr * cl + cr * cr}π = ${showApprox(value, 1, o2)}`],
      why: 'The formula needs the slant height, not the perpendicular height, so Pythagoras is used first. A solid cone also has a circular base, which is added to the curved surface.',
      mistakes: [`Using the perpendicular height in place of the slant height gives ${fixed(PI * cr * ch + PI * cr * cr, 1)} cm².`, `Leaving out the base gives ${fixed(PI * cr * cl, 1)} cm².`],
      wrong: [PI * cr * ch + PI * cr * cr, PI * cr * cl, PI * cr * ch, PI * cr * cl + 2 * PI * cr].map((x) => showApprox(x, 1, o2)),
      verify: () => cl * cl === cr * cr + ch * ch && close(PI * cr * (Math.hypot(cr, ch) + cr), value),
      params: { shape: 'cone', r: cr, h: ch, find: 'total-surface', value },
    }
  }
  const R = r.int(2, 9)
  const cr = r.int(2, 12)
  const h = Fr.of(4 * R ** 3, cr * cr)
  const hd = Fr.toDecimal(h)
  need(hd !== null && hd.replace(/^\d+\.?/, '').length <= 2 && Fr.toNumber(h) >= 1 && Fr.toNumber(h) <= 200)
  const value = Fr.toNumber(h)
  const oc: NumOpts = { unit: 'cm' }
  return {
    prompt: `A solid metal sphere of radius ${R} cm is melted down and made into a solid cone with a base radius of ${cr} cm. The volume of a sphere is 4/3 × π × r³ and the volume of a cone is 1/3 × π × r² × h. Work out the perpendicular height of the cone.`,
    ...exact(value, oc),
    steps: [`Volume of the sphere = 4/3 × π × ${R}³ = ${fmt((4 * R ** 3) / 3, 4)}π`, `The cone has the same volume: 1/3 × π × ${cr}² × h = ${fmt((4 * R ** 3) / 3, 4)}π`, `Multiply both sides by 3 and divide by π: ${cr * cr} × h = ${4 * R ** 3}`, `h = ${4 * R ** 3} ÷ ${cr * cr} = ${fmt(value)} cm`],
    why: 'Melting and recasting does not change the amount of metal, so the two volumes are equal. π appears on both sides and cancels, leaving an equation for h.',
    mistakes: [`Forgetting the 1/3 in the cone formula gives ${fmt((4 * R ** 3) / (3 * cr * cr), 2)} cm.`, `Squaring the sphere's radius instead of cubing it gives ${fmt((4 * R ** 2) / (cr * cr), 2)} cm.`],
    wrong: [(4 * R ** 3) / (3 * cr * cr), (4 * R ** 2) / (cr * cr), (4 * R ** 3) / cr, value * 3].map((x) => show(Number(fmt(x, 2)), oc)),
    verify: () => close((4 / 3) * PI * R ** 3, (1 / 3) * PI * cr * cr * value),
    params: { shape: 'recast', R, r: cr, find: 'height', value },
  }
}

/* ---------- similar shapes ---------- */

const similarShapes: Gen = (r, d, tier) => {
  const o: NumOpts = { unit: 'cm' }
  if (d === 1) {
    const w = r.int(2, 9)
    const l = w + r.int(1, 8)
    const k = r.int(2, 6)
    const value = l * k
    return {
      prompt: `Two rectangles are similar. The smaller rectangle is ${w} cm wide and ${l} cm long. The larger rectangle is ${w * k} cm wide. Work out the length of the larger rectangle.`,
      ...exact(value, o),
      steps: [`Scale factor = ${w * k} ÷ ${w} = ${k}`, `Length of the larger rectangle = ${l} × ${k} = ${value} cm`],
      why: 'Similar shapes are enlargements of each other, so every length is multiplied by the same scale factor.',
      mistakes: [`Adding the difference in widths (${w * k - w}) instead of multiplying gives ${l + w * k - w} cm.`, `Dividing by the scale factor instead of multiplying gives ${fmt(l / k, 2)} cm.`],
      wrong: [l + w * k - w, Number(fmt(l / k, 2)), w * k + l, value + k].map((x) => show(x, o)),
      verify: () => value * w === l * (w * k),
      params: { kind: 'length', a1: w, b1: l, a2: w * k, value },
    }
  }
  if (d === 2 && tier === 'foundation') {
    const sf = r.pick([Fr.of(3, 2), Fr.of(5, 2), Fr.of(5, 4), Fr.of(4, 3), Fr.of(7, 4), Fr.of(5, 3)])
    const ab = sf.d * r.int(2, 6)
    const bc = sf.d * r.int(2, 8)
    need(ab !== bc)
    const pq = Fr.toNumber(Fr.mul(Fr.of(ab), sf))
    const value = Fr.toNumber(Fr.mul(Fr.of(bc), sf))
    return {
      prompt: `Triangle ABC is similar to triangle PQR. AB corresponds to PQ and BC corresponds to QR. AB = ${ab} cm, PQ = ${pq} cm and BC = ${bc} cm. Work out the length of QR.`,
      ...exact(value, o),
      steps: [`Scale factor = PQ ÷ AB = ${pq} ÷ ${ab} = ${fmt(Fr.toNumber(sf), 4)}`, `QR = BC × scale factor = ${bc} × ${fmt(Fr.toNumber(sf), 4)}`, `= ${fmt(value)} cm`],
      why: 'Corresponding sides of similar triangles are in the same ratio, so the scale factor found from one pair of sides applies to every pair.',
      mistakes: [`Adding the difference between AB and PQ gives ${bc + pq - ab} cm.`, `Dividing by the scale factor instead of multiplying gives ${fmt((bc * ab) / pq, 2)} cm.`],
      wrong: [bc + pq - ab, Number(fmt((bc * ab) / pq, 2)), pq + bc, value + 1].map((x) => show(x, o)),
      verify: () => value * ab === bc * pq,
      params: { kind: 'length', a1: ab, b1: bc, a2: pq, value },
    }
  }
  if (d === 2) {
    const h1 = r.int(2, 6)
    const h2 = r.int(3, 9)
    need(h1 < h2 && Fr.gcd(h1, h2) === 1)
    const area1 = h1 * h1 * r.int(1, 6)
    const value = (area1 / (h1 * h1)) * h2 * h2
    const o2: NumOpts = { unit: 'cm²' }
    return {
      prompt: `Two shapes are mathematically similar. The smaller shape is ${h1} cm high and the larger shape is ${h2} cm high. The area of the smaller shape is ${area1} cm². Work out the area of the larger shape.`,
      ...exact(value, o2),
      steps: [`Length scale factor = ${h2} ÷ ${h1} = ${h2}/${h1}`, `Area scale factor = (${h2}/${h1})² = ${h2 * h2}/${h1 * h1}`, `Area = ${area1} × ${h2 * h2}/${h1 * h1} = ${value} cm²`],
      why: 'Area is two-dimensional, so when lengths are multiplied by k the area is multiplied by k².',
      mistakes: [`Using the length scale factor for the area gives ${fmt((area1 * h2) / h1, 2)} cm².`, `Cubing the scale factor, as for volume, gives ${fmt((area1 * h2 ** 3) / h1 ** 3, 2)} cm².`],
      wrong: [(area1 * h2) / h1, (area1 * h2 ** 3) / h1 ** 3, area1 + (h2 - h1), value + h2].map((x) => show(Number(fmt(x, 2)), o2)),
      verify: () => value * h1 * h1 === area1 * h2 * h2,
      params: { kind: 'area', a1: h1, b1: area1, a2: h2, value },
    }
  }
  if (tier === 'foundation') {
    const w = r.int(4, 12)
    const h = w + r.int(2, 8)
    const sf = r.pick([Fr.of(3, 2), Fr.of(5, 2), Fr.of(2), Fr.of(3), Fr.of(7, 2)])
    need(w % sf.d === 0 && h % sf.d === 0)
    const W = Fr.toNumber(Fr.mul(Fr.of(w), sf))
    const H = Fr.toNumber(Fr.mul(Fr.of(h), sf))
    const value = 2 * (W + H)
    return {
      prompt: `A photo is ${w} cm wide and ${h} cm high. It is enlarged so that the new photo is ${W} cm wide and mathematically similar to the original. Work out the perimeter of the enlarged photo.`,
      ...exact(value, o),
      steps: [`Scale factor = ${W} ÷ ${w} = ${fmt(Fr.toNumber(sf))}`, `New height = ${h} × ${fmt(Fr.toNumber(sf))} = ${H} cm`, `Perimeter = 2 × (${W} + ${H})`, `= ${value} cm`],
      why: 'An enlargement multiplies every length by the same scale factor, so the new height comes from the old one. The perimeter then needs both new dimensions.',
      mistakes: [`Adding ${W - w} cm to the height instead of multiplying gives a perimeter of ${2 * (W + h + W - w)} cm.`, `Giving the new height, ${H} cm, instead of the perimeter.`],
      wrong: [2 * (W + h + W - w), H, W + H, 2 * (W + h)].map((x) => show(x, o)),
      verify: () => H * w === h * W && value === 2 * (w + h) * (W / w),
      params: { kind: 'perimeter', a1: w, b1: h, a2: W, value },
    }
  }
  const a = r.int(2, 5)
  const b = r.int(3, 6)
  need(a < b && Fr.gcd(a, b) === 1)
  const m = r.int(1, 9)
  const n = r.int(1, 6)
  const S1 = a * a * m
  const S2 = b * b * m
  const V1 = a ** 3 * n
  const value = b ** 3 * n
  const o3: NumOpts = { unit: 'cm³' }
  return {
    prompt: `Two solid shapes are mathematically similar. The surface area of the smaller solid is ${S1} cm² and the surface area of the larger solid is ${S2} cm². The volume of the smaller solid is ${V1} cm³. Work out the volume of the larger solid.`,
    ...exact(value, o3),
    steps: [`Area scale factor = ${S2} ÷ ${S1} = ${b * b}/${a * a}`, `Length scale factor = √(${b * b}/${a * a}) = ${b}/${a}`, `Volume scale factor = (${b}/${a})³ = ${b ** 3}/${a ** 3}`, `Volume = ${V1} × ${b ** 3}/${a ** 3} = ${value} cm³`],
    why: 'Areas scale by k² and volumes by k³. The square root of the area ratio gives the length scale factor k, which is then cubed for the volume.',
    mistakes: [`Using the area scale factor for the volume gives ${fmt((V1 * S2) / S1, 2)} cm³.`, `Using the length scale factor without cubing gives ${fmt((V1 * b) / a, 2)} cm³.`],
    wrong: [(V1 * S2) / S1, (V1 * b) / a, (V1 * S2 * S2) / (S1 * S1), value + V1].map((x) => show(Number(fmt(x, 2)), o3)),
    verify: () => (S2 * S2 * S2) * (V1 * V1) === (S1 * S1 * S1) * (value * value),
    params: { kind: 'volume', a1: S1, a2: S2, b1: V1, value },
  }
}

/* ---------- vectors ---------- */

const VEC_NOTE = 'written as column vectors in the form (top number, bottom number)'

const vectors: Gen = (r, d, tier) => {
  const a: P2 = [r.nz(-7, 9), r.nz(-7, 9)]
  const b: P2 = [r.nz(-7, 9), r.nz(-7, 9)]
  need(a[0] !== b[0] || a[1] !== b[1])
  const intro = `a = ${point(a[0], a[1])} and b = ${point(b[0], b[1])}, ${VEC_NOTE}.`
  const vecAns = (v: P2) => text(point(v[0], v[1]), pointAccept(v[0], v[1]))
  if (d === 1) {
    const plus = r.bool()
    const v: P2 = plus ? [a[0] + b[0], a[1] + b[1]] : [a[0] - b[0], a[1] - b[1]]
    const other: P2 = plus ? [a[0] - b[0], a[1] - b[1]] : [a[0] + b[0], a[1] + b[1]]
    return {
      prompt: `${intro} Work out a ${plus ? '+' : '−'} b.`,
      ...vecAns(v),
      steps: [`Top numbers: ${fmt(a[0])} ${plus ? '+' : '−'} ${br(b[0])} = ${fmt(v[0])}`, `Bottom numbers: ${fmt(a[1])} ${plus ? '+' : '−'} ${br(b[1])} = ${fmt(v[1])}`, `a ${plus ? '+' : '−'} b = ${point(v[0], v[1])}`],
      why: 'Vectors are added or subtracted one component at a time: the horizontal parts together and the vertical parts together.',
      mistakes: [`${plus ? 'Subtracting' : 'Adding'} instead gives ${point(other[0], other[1])}.`, `Mixing the top number of one vector with the bottom number of the other.`],
      wrong: [point(other[0], other[1]), point(v[1], v[0]), point(v[0], -v[1] || 1), point(a[0] * b[0], a[1] * b[1]), point(v[0] + 1, v[1])],
      verify: () => (plus ? v[0] - b[0] === a[0] && v[1] - b[1] === a[1] : v[0] + b[0] === a[0] && v[1] + b[1] === a[1]),
      params: { a, b, p: 1, q: plus ? 1 : -1, result: v },
    }
  }
  const p = r.int(2, 4)
  const q = r.pick([-3, -2, 2, 3])
  if (d === 2) {
    const v: P2 = [p * a[0] + q * b[0], p * a[1] + q * b[1]]
    const expr = `${p}a ${q < 0 ? '−' : '+'} ${Math.abs(q)}b`
    return {
      prompt: `${intro} Work out ${expr}.`,
      ...vecAns(v),
      steps: [`${p}a = ${point(p * a[0], p * a[1])}`, `${Math.abs(q)}b = ${point(Math.abs(q) * b[0], Math.abs(q) * b[1])}`, `${expr} = ${point(v[0], v[1])}`],
      why: 'Multiplying a vector by a number multiplies both components. The results are then combined component by component.',
      mistakes: [`Multiplying only the top numbers gives ${point(v[0], a[1] + (q < 0 ? -1 : 1) * b[1])}.`, `${q < 0 ? 'Adding' : 'Subtracting'} instead gives ${point(p * a[0] - q * b[0], p * a[1] - q * b[1])}.`],
      wrong: [point(v[0], a[1] + (q < 0 ? -1 : 1) * b[1]), point(p * a[0] - q * b[0], p * a[1] - q * b[1]), point(a[0] + b[0], a[1] + b[1]), point(v[1], v[0]), point(v[0], v[1] + 1)],
      verify: () => (v[0] - q * b[0]) / p === a[0] && (v[1] - q * b[1]) / p === a[1],
      params: { a, b, p, q, result: v },
    }
  }
  if (tier === 'foundation' || r.bool()) {
    const c: P2 = [b[0] - p * a[0], b[1] - p * a[1]]
    return {
      prompt: `${intro} The vector c is such that ${p}a + c = b. Work out c.`,
      ...vecAns(c),
      steps: [`Rearrange: c = b − ${p}a`, `${p}a = ${point(p * a[0], p * a[1])}`, `c = ${point(b[0], b[1])} − ${point(p * a[0], p * a[1])} = ${point(c[0], c[1])}`],
      why: 'A vector equation can be rearranged like an ordinary equation, then worked out one component at a time.',
      mistakes: [`Adding instead of subtracting gives ${point(b[0] + p * a[0], b[1] + p * a[1])}.`, `Subtracting the wrong way round gives ${point(-c[0], -c[1])}.`],
      wrong: [point(b[0] + p * a[0], b[1] + p * a[1]), point(-c[0], -c[1]), point(b[0] - a[0], b[1] - a[1]), point(c[1], c[0]), point(c[0] + 1, c[1])],
      verify: () => p * a[0] + c[0] === b[0] && p * a[1] + c[1] === b[1],
      params: { a, b, p, q: -1, result: c },
    }
  }
  const v: P2 = [p * a[0] - b[0], p * a[1] - b[1]]
  const value = Math.hypot(v[0], v[1])
  need(v[0] !== 0 && v[1] !== 0)
  return {
    prompt: `${intro} Work out the magnitude of the vector ${p}a − b. Give your answer correct to 1 decimal place.`,
    ...approx(value, 1),
    steps: [`${p}a − b = ${point(p * a[0], p * a[1])} − ${point(b[0], b[1])} = ${point(v[0], v[1])}`, `Magnitude = √(${br(v[0])}² + ${br(v[1])}²) = √${v[0] ** 2 + v[1] ** 2}`, `= ${fixed(value, 1)}`],
    why: 'The components of a vector are the two shorter sides of a right-angled triangle, so its length (magnitude) comes from Pythagoras.',
    mistakes: [`Adding the components gives ${fmt(v[0] + v[1])}.`, `Forgetting to square root gives ${v[0] ** 2 + v[1] ** 2}.`],
    wrong: [Math.abs(v[0] + v[1]) || 1, v[0] ** 2 + v[1] ** 2, Math.abs(v[0]) + Math.abs(v[1]), value + 1].map((x) => showApprox(x, 1)),
    verify: () => close(dist([p * a[0], p * a[1]], b), value),
    params: { a, b, p, q: -1, result: v, value },
  }
}

export const GEOMETRY_TOPICS: TopicDef[] = [
  { id: 'area-perimeter', name: 'Area and perimeter', area: 'geometry', tier: 'both', summary: 'Find the perimeter and area of rectangles, triangles, parallelograms and trapezia.', gen: areaPerimeter },
  { id: 'circles', name: 'Circles', area: 'geometry', tier: 'both', summary: 'Work out the circumference and area of circles and semicircles.', gen: circles },
  { id: 'volume-prisms', name: 'Volume of cuboids, prisms and cylinders', area: 'geometry', tier: 'both', summary: 'Find the volume and surface area of cuboids, prisms and cylinders.', gen: volumePrisms },
  { id: 'angles-polygons', name: 'Angles in polygons', area: 'geometry', tier: 'both', summary: 'Use the interior and exterior angle facts for triangles, quadrilaterals and other polygons.', gen: anglesPolygons },
  { id: 'pythagoras', name: "Pythagoras' theorem", area: 'geometry', tier: 'both', summary: "Use Pythagoras' theorem to find missing lengths in right-angled triangles.", gen: pythagoras },
  { id: 'trigonometry', name: 'Right-angle trigonometry', area: 'geometry', tier: 'both', summary: 'Use sine, cosine and tangent to find sides and angles in right-angled triangles.', gen: trigonometry },
  { id: 'similar-shapes', name: 'Similar shapes', area: 'geometry', tier: 'both', summary: 'Use scale factors for lengths in similar shapes, and for areas and volumes at Higher tier.', gen: similarShapes },
  { id: 'vectors', name: 'Vectors', area: 'geometry', tier: 'both', summary: 'Add, subtract and scale column vectors.', gen: vectors },
  { id: 'sine-cosine-rule', name: 'Sine rule, cosine rule and area of a triangle', area: 'geometry', tier: 'higher', summary: 'Use the sine rule, the cosine rule and ½ab sin C in any triangle.', gen: sineCosineRule },
  { id: 'spheres-cones', name: 'Spheres and cones', area: 'geometry', tier: 'higher', summary: 'Work out the volume and surface area of spheres, hemispheres and cones.', gen: spheresCones },
]
