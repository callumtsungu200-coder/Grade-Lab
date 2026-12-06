/* Ratio, proportion and rates of change: ratio, direct proportion, speed,
   density, compound interest, unit conversions and (Higher) proportion
   equations of the form y = kxⁿ and y = k/xⁿ. */

import * as Fr from '../fraction'
import { fmt, money, withUnit } from '../format'
import { approx, close, exact, need, ratioAns, show, showApprox, showRatio, sum, type Gen, type NumOpts } from './helpers'
import type { TopicDef } from '../topics'

const NAMES = ['Amir', 'Beth', 'Chen', 'Dana', 'Eli', 'Fay', 'Gus', 'Hana', 'Idris', 'Jo']
const om: NumOpts = { money: true }

/* ---------- ratio ---------- */

const ratioSharing: Gen = (r, d) => {
  const three = r.next() < 0.3
  const base = three ? [r.int(1, 6), r.int(1, 7), r.int(1, 8)] : [r.int(1, 9), r.int(1, 9)]
  need(base.reduce((g, p) => Fr.gcd(g, p), 0) === 1 && new Set(base).size === base.length)
  const total = sum(base)
  if (d === 1) {
    const k = r.int(2, 12)
    const given = base.map((p) => p * k)
    const f = [2, 3, 5].find((p) => k % p === 0 && k !== p)
    return {
      prompt: `Write the ratio ${showRatio(given)} in its simplest form.`,
      ...ratioAns(base),
      steps: [`The highest common factor of ${given.join(', ').replace(/, ([^,]*)$/, ' and $1')} is ${k}`, `Divide every part by ${k}: ${showRatio(given)} = ${showRatio(base)}`],
      why: 'Dividing every part of a ratio by the same number keeps the parts in the same proportion. Dividing by the highest common factor gives the simplest form.',
      mistakes: [f ? `Dividing by a common factor that is not the highest leaves ${showRatio(given.map((p) => p / f))}, which can be simplified further.` : `Dividing only one part by ${k} gives ${showRatio([base[0], ...given.slice(1)])}.`, `Writing the parts in the wrong order: ${showRatio([...base].reverse())}.`],
      wrong: [f ? showRatio(given.map((p) => p / f)) : showRatio([base[0], ...given.slice(1)]), showRatio([...base].reverse()), showRatio(base.map((p, i) => (i === 0 ? p + 1 : p))), showRatio(given.map((p) => p - (k - 1)))],
      verify: () => base.reduce((g, p) => Fr.gcd(g, p), 0) === 1 && given.every((p, i) => p * base[0] === given[0] * base[i]),
      params: { given, simplest: base },
    }
  }
  const names = r.shuffle(NAMES).slice(0, base.length)
  const who = r.int(0, base.length - 1)
  const nameList = names.length === 2 ? names.join(' and ') : `${names[0]}, ${names[1]} and ${names[2]}`
  if (d === 2) {
    const unit = r.int(2, 25)
    const amount = total * unit
    const share = base[who] * unit
    return {
      prompt: `${nameList} share £${amount} in the ratio ${showRatio(base)}. How much does ${names[who]} get?`,
      ...exact(share, om),
      steps: [`Total number of parts = ${base.join(' + ')} = ${total}`, `One part = £${amount} ÷ ${total} = £${unit}`, `${names[who]} gets ${base[who]} part${base[who] === 1 ? '' : 's'}: ${base[who]} × £${unit} = £${share}`],
      why: 'The ratio splits the amount into equal parts. Dividing by the total number of parts gives the value of one part, which scales up to each share.',
      mistakes: [`Dividing the amount by ${names[who]}'s own number of parts gives ${money(amount / base[who])}.`, `Sharing equally between the ${base.length} people gives ${money(amount / base.length)}.`],
      wrong: [money(Number(fmt(amount / base[who], 2))), money(Number(fmt(amount / base.length, 2))), money(base[(who + 1) % base.length] * unit), money(unit)],
      verify: () => {
        const shares = base.map((p) => p * unit)
        return sum(shares) === amount && shares.every((s, i) => s * base[0] === shares[0] * base[i]) && shares[who] === share
      },
      params: { amount, ratio: base, who, share },
    }
  }
  need(base.length === 2 && base[0] !== base[1])
  const [lo, hi] = base[0] < base[1] ? [0, 1] : [1, 0]
  const unit = r.int(2, 20)
  const diff = (base[hi] - base[lo]) * unit
  const askTotal = r.bool()
  const value = askTotal ? total * unit : base[lo] * unit
  return {
    prompt: `${nameList} share some money in the ratio ${showRatio(base)}. ${names[hi]} gets £${diff} more than ${names[lo]}. ${askTotal ? 'How much money do they share in total?' : `How much does ${names[lo]} get?`}`,
    ...exact(value, om),
    steps: [
      `The difference between the shares is ${base[hi]} − ${base[lo]} = ${base[hi] - base[lo]} part${base[hi] - base[lo] === 1 ? '' : 's'}`,
      `${base[hi] - base[lo]} part${base[hi] - base[lo] === 1 ? '' : 's'} = £${diff}, so one part = £${diff} ÷ ${base[hi] - base[lo]} = £${unit}`,
      askTotal ? `Total = ${total} parts = ${total} × £${unit} = £${value}` : `${names[lo]} gets ${base[lo]} part${base[lo] === 1 ? '' : 's'} = ${base[lo]} × £${unit} = £${value}`,
    ],
    why: 'The extra money matches the difference in the number of parts, which gives the value of one part. Every other amount is a multiple of that.',
    mistakes: [`Treating £${diff} as the total and sharing it gives one part = ${money(Number(fmt(diff / total, 2)))}.`, askTotal ? `Giving one person's share instead of the total.` : `Giving ${names[hi]}'s share, £${base[hi] * unit}.`],
    wrong: [askTotal ? base[hi] * unit : base[hi] * unit, askTotal ? diff * total : total * unit, Number(fmt((diff / total) * (askTotal ? total : base[lo]), 2)), askTotal ? value + diff : unit, value + unit].map((w) => show(w, om)),
    verify: () => {
      const u = Fr.of(diff, base[hi] - base[lo])
      return Fr.isInt(u) && base[hi] * u.n - base[lo] * u.n === diff && (askTotal ? (base[0] + base[1]) * u.n === value : base[lo] * u.n === value)
    },
    params: { ratio: base, diff, askTotal, value },
  }
}

/* ---------- direct proportion ---------- */

const directProportion: Gen = (r, d) => {
  if (d === 1) {
    const unit = r.int(3, 50) * 5
    const n1 = r.int(2, 9)
    const n2 = r.int(3, 15)
    need(n1 !== n2 && n2 % n1 !== 0)
    const item = r.pick(['pens', 'notebooks', 'batteries', 'oranges', 'stickers', 'candles', 'bread rolls'])
    const c1 = (unit * n1) / 100
    const value = (unit * n2) / 100
    return {
      prompt: `${n1} ${item} cost ${money(c1)}. Work out the cost of ${n2} ${item}.`,
      ...exact(value, om),
      steps: [`Cost of 1: ${money(c1)} ÷ ${n1} = ${money(unit / 100)}`, `Cost of ${n2}: ${money(unit / 100)} × ${n2} = ${money(value)}`],
      why: 'The cost is directly proportional to the number bought, so finding the cost of one (the unitary method) lets you scale to any number.',
      mistakes: [`Multiplying the given cost by ${n2} without first dividing by ${n1} gives ${money(c1 * n2)}.`, `Adding ${n2 - n1 > 0 ? n2 - n1 : n1 - n2} to the cost instead of scaling.`],
      wrong: [c1 * n2, unit / 100, (c1 * n1) / n2, value + unit / 100].map((w) => show(Number(fmt(w, 2)), om)),
      verify: () => Math.round(value * 100) * n1 === Math.round(c1 * 100) * n2,
      params: { n1, c1, n2, value },
    }
  }
  if (d === 2) {
    const per = r.int(5, 30) * 5
    const n1 = r.pick([2, 4, 6, 8])
    const [what, unit] = r.pick([['flour', 'g'], ['sugar', 'g'], ['milk', 'ml'], ['rice', 'g'], ['stock', 'ml'], ['butter', 'g']] as const)
    const q1 = per * n1
    if (r.bool()) {
      const n2 = r.pick([3, 5, 7, 9, 10, 12, 15])
      need(n2 !== n1)
      const o: NumOpts = { unit }
      const value = per * n2
      return {
        prompt: `A recipe for ${n1} people uses ${q1} ${unit} of ${what}. How much ${what} is needed for ${n2} people?`,
        ...exact(value, o),
        steps: [`For 1 person: ${q1} ÷ ${n1} = ${per} ${unit}`, `For ${n2} people: ${per} × ${n2} = ${value} ${unit}`],
        why: 'The amount of each ingredient is directly proportional to the number of people, so find the amount for one person and multiply.',
        mistakes: [`Adding ${Math.abs(n2 - n1)} ${unit} for the extra people instead of scaling.`, `Multiplying by ${n2} without dividing by ${n1} first gives ${q1 * n2} ${unit}.`],
        wrong: [q1 * n2, q1 + (n2 - n1), per, Number(fmt((q1 * n1) / n2, 1))].map((w) => show(w, o)),
        verify: () => value * n1 === q1 * n2,
        params: { n1, q1, n2, value },
      }
    }
    const people = r.int(5, 18)
    need(people !== n1)
    const have = per * people
    return {
      prompt: `A recipe for ${n1} people uses ${q1} ${unit} of ${what}. What is the greatest number of people that can be served using ${have} ${unit} of ${what}?`,
      ...exact(people),
      steps: [`For 1 person: ${q1} ÷ ${n1} = ${per} ${unit}`, `Number of people: ${have} ÷ ${per} = ${people}`],
      why: 'Finding the amount one person needs turns the question into a division: how many of those amounts fit into what is available.',
      mistakes: [`Dividing ${have} by ${q1} gives the number of batches, ${fmt(have / q1, 2)}, not the number of people.`, `Dividing by the number of people in the recipe instead of the amount per person.`],
      wrong: [fmt(have / q1, 2), fmt(have / n1, 1), fmt(people + n1), fmt(people * n1)],
      verify: () => people * q1 === have * n1,
      params: { n1, q1, have, value: people },
    }
  }
  const pA = r.int(12, 70)
  const pB = r.int(12, 70)
  const nA = r.pick([4, 5, 6, 8])
  const nB = r.pick([9, 10, 12, 15, 20])
  need(pA !== pB && Math.abs(pA - pB) <= 12)
  const cA = (pA * nA) / 100
  const cB = (pB * nB) / 100
  const item = r.pick(['pencils', 'teabags', 'batteries', 'eggs', 'bread rolls', 'tennis balls'])
  const value = Math.abs(pA - pB)
  const o: NumOpts = { unit: 'p' }
  return {
    prompt: `A shop sells ${item} in two packs. Pack A has ${nA} ${item} for ${money(cA)}. Pack B has ${nB} ${item} for ${money(cB)}. Work out how much less each item costs in the better value pack. Give your answer in pence.`,
    ...exact(value, o),
    steps: [`Pack A: ${fmt(pA * nA)}p ÷ ${nA} = ${pA}p each`, `Pack B: ${fmt(pB * nB)}p ÷ ${nB} = ${pB}p each`, `Pack ${pA < pB ? 'A' : 'B'} is better value. Difference: ${Math.max(pA, pB)} − ${Math.min(pA, pB)} = ${value}p`],
    why: 'Packs of different sizes can only be compared fairly by finding the cost of the same amount in each, here one item.',
    mistakes: [`Comparing the pack prices instead of the price per item gives ${fmt(Math.abs(pA * nA - pB * nB))}p.`, `Dividing the number of items by the price instead of the price by the number of items.`],
    wrong: [Math.abs(pA * nA - pB * nB), Math.min(pA, pB), Math.max(pA, pB), value + 1, value * 2].map((w) => show(w, o)),
    verify: () => Fr.eq(Fr.sub(Fr.of(Math.round(cA * 100), nA), Fr.of(Math.round(cB * 100), nB)), Fr.of(pA - pB)) && value > 0,
    params: { nA, cA, nB, cB, value },
  }
}

/* ---------- speed, distance, time ---------- */

const speedDistanceTime: Gen = (r, d) => {
  const [du, tu, su] = r.pick([['km', 'hours', 'km/h'], ['miles', 'hours', 'mph'], ['m', 'seconds', 'm/s']] as const)
  const mover = r.pick(['A car', 'A cyclist', 'A train', 'A runner', 'A coach', 'A boat'])
  if (d === 1) {
    const s = su === 'm/s' ? r.int(2, 15) : r.int(3, 15) * 5
    const t = r.int(2, 9)
    const dist = s * t
    const k = r.int(0, 2)
    if (k === 0) {
      const o: NumOpts = { unit: su }
      return {
        prompt: `${mover} travels ${dist} ${du} in ${t} ${tu}. Work out its average speed.`,
        ...exact(s, o),
        steps: [`Speed = distance ÷ time`, `${dist} ÷ ${t} = ${s} ${su}`],
        why: 'Speed is the distance covered in each unit of time, so it is the total distance divided by the time taken.',
        mistakes: [`Multiplying distance by time gives ${dist * t}.`, `Dividing time by distance gives ${fmt(t / dist, 3)}.`],
        wrong: [dist * t, dist - t, dist + t, s + 5].map((w) => show(w, o)),
        verify: () => s * t === dist,
        params: { dist, time: t, speed: s, find: 'speed' },
      }
    }
    if (k === 1) {
      const o: NumOpts = { unit: du }
      return {
        prompt: `${mover} travels at an average speed of ${s} ${su} for ${t} ${tu}. Work out the distance it travels.`,
        ...exact(dist, o),
        steps: [`Distance = speed × time`, `${s} × ${t} = ${dist} ${du}`],
        why: 'Travelling ' + s + ' ' + du + ' in every unit of time for ' + t + ' units of time covers ' + t + ' lots of ' + s + '.',
        mistakes: [`Dividing speed by time gives ${fmt(s / t, 2)} ${du}.`, `Adding the speed and the time gives ${s + t} ${du}.`],
        wrong: [fmt(s / t, 2), fmt(s + t), fmt(dist + s), fmt(dist * 2)].map((w) => withUnit(w, du)),
        verify: () => dist / t === s,
        params: { dist, time: t, speed: s, find: 'distance' },
      }
    }
    const o: NumOpts = { unit: tu }
    return {
      prompt: `${mover} travels ${dist} ${du} at an average speed of ${s} ${su}. Work out the time taken.`,
      ...exact(t, o),
      steps: [`Time = distance ÷ speed`, `${dist} ÷ ${s} = ${t} ${tu}`],
      why: 'The time is how many lots of the speed fit into the distance.',
      mistakes: [`Multiplying distance by speed gives ${dist * s}.`, `Dividing speed by distance gives ${fmt(s / dist, 3)}.`],
      wrong: [fmt(dist * s), fmt(s / dist, 3), fmt(t + 1), fmt(dist - s)].map((w) => withUnit(w, tu)),
      verify: () => s * t === dist,
      params: { dist, time: t, speed: s, find: 'time' },
    }
  }
  if (d === 2) {
    const s = r.int(2, 18) * 5
    const minutes = r.pick([10, 12, 15, 20, 24, 30, 36, 40, 45, 48, 50, 75, 90, 105, 135, 150])
    const dist = Fr.mul(Fr.of(s), Fr.of(minutes, 60))
    need(Fr.isInt(dist))
    const unit = du === 'm' ? 'km' : du
    const sUnit = unit === 'km' ? 'km/h' : 'mph'
    if (r.bool()) {
      const o: NumOpts = { unit: 'minutes' }
      return {
        prompt: `${mover} travels ${dist.n} ${unit} at an average speed of ${s} ${sUnit}. Work out the time taken. Give your answer in minutes.`,
        ...exact(minutes, o),
        steps: [`Time = distance ÷ speed = ${dist.n} ÷ ${s} = ${fmt(minutes / 60, 4)} hours`, `Convert to minutes: ${fmt(minutes / 60, 4)} × 60 = ${minutes} minutes`],
        why: 'Dividing a distance by a speed in ' + sUnit + ' gives a time in hours. There are 60 minutes in an hour, so multiply by 60.',
        mistakes: [`Reading the decimal part of the hours as minutes: ${fmt(minutes / 60, 2)} hours is not ${fmt(minutes / 60, 2).replace('.', ' hours ')} minutes.`, `Multiplying by 100 instead of 60 gives ${fmt((minutes / 60) * 100, 1)} minutes.`],
        wrong: [fmt((minutes / 60) * 100, 1), fmt(minutes / 60, 2), fmt((s / dist.n) * 60, 1), fmt(minutes + 10)].map((w) => withUnit(w, 'minutes')),
        verify: () => Fr.eq(Fr.mul(Fr.of(s), Fr.of(minutes, 60)), dist),
        params: { dist: dist.n, minutes, speed: s, find: 'minutes' },
      }
    }
    const o: NumOpts = { unit: sUnit }
    return {
      prompt: `${mover} travels ${dist.n} ${unit} in ${minutes} minutes. Work out its average speed in ${sUnit}.`,
      ...exact(s, o),
      steps: [`Convert the time to hours: ${minutes} ÷ 60 = ${fmt(minutes / 60, 4)} hours`, `Speed = distance ÷ time = ${dist.n} ÷ ${fmt(minutes / 60, 4)} = ${s} ${sUnit}`],
      why: 'A speed in ' + sUnit + ' needs the time in hours, so the minutes are converted before dividing.',
      mistakes: [`Dividing by the time in minutes gives ${fmt(dist.n / minutes, 2)}, which is ${unit} per minute.`, `Writing ${minutes} minutes as ${fmt(minutes / 100, 2)} hours gives ${fmt(dist.n / (minutes / 100), 1)} ${sUnit}.`],
      wrong: [fmt(dist.n / minutes, 2), fmt(dist.n / (minutes / 100), 1), fmt(dist.n * (minutes / 60), 1), fmt(s + 10)].map((w) => withUnit(w, sUnit)),
      verify: () => Fr.eq(Fr.div(dist, Fr.of(minutes, 60)), Fr.of(s)),
      params: { dist: dist.n, minutes, speed: s, find: 'speed' },
    }
  }
  const s1 = r.int(3, 9) * 10
  const s2 = r.int(3, 9) * 10
  const t1 = r.int(1, 6) / 2
  const t2 = r.int(1, 6) / 2
  need(s1 !== s2 && t1 !== t2)
  const d1 = s1 * t1
  const d2 = s2 * t2
  const value = (d1 + d2) / (t1 + t2)
  const o: NumOpts = { unit: 'km/h' }
  return {
    prompt: `A driver travels ${fmt(d1)} km at an average speed of ${s1} km/h, then a further ${fmt(d2)} km at an average speed of ${s2} km/h. Work out the average speed for the whole journey. Give your answer in km/h correct to 1 decimal place.`,
    ...approx(value, 1, o),
    steps: [
      `Time for the first part: ${fmt(d1)} ÷ ${s1} = ${fmt(t1)} hours`,
      `Time for the second part: ${fmt(d2)} ÷ ${s2} = ${fmt(t2)} hours`,
      `Total distance = ${fmt(d1)} + ${fmt(d2)} = ${fmt(d1 + d2)} km and total time = ${fmt(t1)} + ${fmt(t2)} = ${fmt(t1 + t2)} hours`,
      `Average speed = ${fmt(d1 + d2)} ÷ ${fmt(t1 + t2)} = ${showApprox(value, 1, o)}`,
    ],
    why: 'Average speed is total distance divided by total time. The two speeds cannot simply be averaged, because different amounts of time are spent at each.',
    mistakes: [`Averaging the two speeds gives ${fmt((s1 + s2) / 2, 1)} km/h.`, `Dividing the total distance by 2 because there are two parts.`],
    wrong: [(s1 + s2) / 2, (d1 + d2) / 2, (d1 + d2) / Math.max(t1, t2), value + 5].map((w) => showApprox(w, 1, o)),
    verify: () => close(value * (t1 + t2), d1 + d2) && close(d1 / s1 + d2 / s2, t1 + t2) && value > Math.min(s1, s2) && value < Math.max(s1, s2),
    params: { d1, s1, d2, s2, value },
  }
}

/* ---------- density ---------- */

const density: Gen = (r, d) => {
  const dens = r.int(5, 200) / 10
  const material = r.pick(['metal', 'plastic', 'wood', 'glass', 'stone', 'rubber'])
  const du: NumOpts = { unit: 'g/cm³' }
  if (d === 1) {
    const vol = r.int(2, 60) * 5
    const mass = Number(fmt(dens * vol, 4))
    const k = r.int(0, 2)
    if (k === 0) {
      return {
        prompt: `A piece of ${material} has a mass of ${fmt(mass)} g and a volume of ${vol} cm³. Work out its density.`,
        ...exact(dens, du),
        steps: [`Density = mass ÷ volume`, `${fmt(mass)} ÷ ${vol} = ${fmt(dens)} g/cm³`],
        why: 'Density is the mass of each unit of volume, so it is the mass divided by the volume.',
        mistakes: [`Dividing volume by mass gives ${fmt(vol / mass, 3)} g/cm³.`, `Multiplying mass by volume gives ${fmt(mass * vol)} g/cm³.`],
        wrong: [fmt(vol / mass, 3), fmt(mass * vol), fmt(dens * 10), fmt(dens + 1)].map((w) => withUnit(w, 'g/cm³')),
        verify: () => close(dens * vol, mass),
        params: { mass, vol, dens, find: 'density' },
      }
    }
    if (k === 1) {
      const o: NumOpts = { unit: 'g' }
      return {
        prompt: `A piece of ${material} has a density of ${fmt(dens)} g/cm³ and a volume of ${vol} cm³. Work out its mass.`,
        ...exact(mass, o),
        steps: [`Mass = density × volume`, `${fmt(dens)} × ${vol} = ${fmt(mass)} g`],
        why: 'Each cm³ has a mass of ' + fmt(dens) + ' g, so ' + vol + ' cm³ has ' + vol + ' times that mass.',
        mistakes: [`Dividing the volume by the density gives ${fmt(vol / dens, 2)} g.`, `Dividing the density by the volume gives ${fmt(dens / vol, 4)} g.`],
        wrong: [fmt(vol / dens, 2), fmt(dens / vol, 4), fmt(mass / 10), fmt(dens + vol)].map((w) => withUnit(w, 'g')),
        verify: () => close(mass / vol, dens),
        params: { mass, vol, dens, find: 'mass' },
      }
    }
    const o: NumOpts = { unit: 'cm³' }
    return {
      prompt: `A piece of ${material} has a mass of ${fmt(mass)} g and a density of ${fmt(dens)} g/cm³. Work out its volume.`,
      ...exact(vol, o),
      steps: [`Volume = mass ÷ density`, `${fmt(mass)} ÷ ${fmt(dens)} = ${vol} cm³`],
      why: 'The volume is how many lots of ' + fmt(dens) + ' g (the mass of 1 cm³) fit into the total mass.',
      mistakes: [`Multiplying mass by density gives ${fmt(mass * dens, 2)} cm³.`, `Dividing density by mass gives ${fmt(dens / mass, 4)} cm³.`],
      wrong: [fmt(mass * dens, 2), fmt(dens / mass, 4), fmt(vol * 10), fmt(vol + 5)].map((w) => withUnit(w, 'cm³')),
      verify: () => close(dens * vol, mass),
      params: { mass, vol, dens, find: 'volume' },
    }
  }
  if (d === 2) {
    const l = r.int(2, 12)
    const w = r.int(2, 9)
    const h = r.int(2, 8)
    const vol = l * w * h
    const mass = Number(fmt(dens * vol, 4))
    if (r.bool()) {
      return {
        prompt: `A solid block of ${material} is a cuboid measuring ${l} cm by ${w} cm by ${h} cm. The block has a mass of ${fmt(mass)} g. Work out the density of the ${material}.`,
        ...exact(dens, du),
        steps: [`Volume = ${l} × ${w} × ${h} = ${vol} cm³`, `Density = mass ÷ volume = ${fmt(mass)} ÷ ${vol}`, `= ${fmt(dens)} g/cm³`],
        why: 'The volume is not given directly, so it is found from the dimensions first. Density is then mass divided by volume.',
        mistakes: [`Adding the dimensions instead of multiplying gives a volume of ${l + w + h} cm³ and a density of ${fmt(mass / (l + w + h), 2)} g/cm³.`, `Dividing volume by mass gives ${fmt(vol / mass, 3)} g/cm³.`],
        wrong: [fmt(mass / (l + w + h), 2), fmt(vol / mass, 3), fmt(mass / (l * w), 2), fmt(dens * 2)].map((x) => withUnit(x, 'g/cm³')),
        verify: () => close((mass / l / w) / h, dens),
        params: { l, w, h, mass, dens, find: 'density' },
      }
    }
    const o: NumOpts = { unit: 'g' }
    return {
      prompt: `A solid block of ${material} is a cuboid measuring ${l} cm by ${w} cm by ${h} cm. The density of the ${material} is ${fmt(dens)} g/cm³. Work out the mass of the block.`,
      ...exact(mass, o),
      steps: [`Volume = ${l} × ${w} × ${h} = ${vol} cm³`, `Mass = density × volume = ${fmt(dens)} × ${vol}`, `= ${fmt(mass)} g`],
      why: 'The volume comes from the dimensions. Each cm³ has a mass of ' + fmt(dens) + ' g, so multiply by the volume.',
      mistakes: [`Dividing the volume by the density gives ${fmt(vol / dens, 2)} g.`, `Using only two of the dimensions gives ${fmt(dens * l * w, 2)} g.`],
      wrong: [fmt(vol / dens, 2), fmt(dens * l * w, 2), fmt(dens * (l + w + h), 2), fmt(mass * 2)].map((x) => withUnit(x, 'g')),
      verify: () => close(mass / dens, vol) && close(mass / (l * w * h), dens),
      params: { l, w, h, mass, dens, find: 'mass' },
    }
  }
  const dA = r.int(6, 14) / 10
  const dB = r.int(6, 14) / 10
  const vA = r.int(2, 12) * 50
  const vB = r.int(2, 12) * 50
  need(dA !== dB && vA !== vB)
  const mA = dA * vA
  const mB = dB * vB
  const value = (mA + mB) / (vA + vB)
  return {
    prompt: `Liquid A has a density of ${fmt(dA)} g/cm³. Liquid B has a density of ${fmt(dB)} g/cm³. ${vA} cm³ of liquid A is mixed with ${vB} cm³ of liquid B. Work out the density of the mixture. Give your answer correct to 2 decimal places.`,
    ...approx(value, 2, du),
    steps: [
      `Mass of A = ${fmt(dA)} × ${vA} = ${fmt(mA)} g`,
      `Mass of B = ${fmt(dB)} × ${vB} = ${fmt(mB)} g`,
      `Total mass = ${fmt(mA + mB)} g and total volume = ${vA} + ${vB} = ${vA + vB} cm³`,
      `Density = ${fmt(mA + mB)} ÷ ${vA + vB} = ${showApprox(value, 2, du)}`,
    ],
    why: 'The density of a mixture is its total mass divided by its total volume. The two densities cannot just be averaged unless the volumes are equal.',
    mistakes: [`Averaging the two densities gives ${showApprox((dA + dB) / 2, 2, du)}.`, `Adding the two densities gives ${showApprox(dA + dB, 2, du)}.`],
    wrong: [(dA + dB) / 2, dA + dB, (vA + vB) / (mA + mB), value + 0.1, value - 0.07].map((w) => showApprox(w, 2, du)),
    verify: () => close(value * (vA + vB), dA * vA + dB * vB) && value > Math.min(dA, dB) && value < Math.max(dA, dB),
    params: { dA, dB, vA, vB, value },
  }
}

/* ---------- compound interest and depreciation ---------- */

const growYears = (start: number, ratePerMille: number[], sign: 1 | -1): Fr.Frac => {
  let v = Fr.of(start)
  for (const rate of ratePerMille) v = Fr.mul(v, Fr.of(1000 + sign * rate, 1000))
  return v
}

const compoundInterest: Gen = (r, d) => {
  const P = r.int(2, 50) * 100
  if (d === 1) {
    const rate = r.pick([1.5, 2, 2.5, 3, 4, 5])
    const n = r.int(2, 6)
    const yearly = (P * rate) / 100
    const interest = yearly * n
    const total = r.bool()
    const value = total ? P + interest : interest
    return {
      prompt: `£${P} is invested at ${fmt(rate)}% simple interest per year. Work out the ${total ? 'total value of the investment' : 'total interest earned'} after ${n} years.`,
      ...exact(value, om),
      steps: [`Interest for one year: ${fmt(rate)}% of £${P} = ${money(yearly)}`, `Interest for ${n} years: ${n} × ${money(yearly)} = ${money(interest)}`, ...(total ? [`Total value: £${P} + ${money(interest)} = ${money(value)}`] : [])],
      why: 'With simple interest the same amount of interest is added every year, because it is always worked out on the original amount.',
      mistakes: [total ? `Giving only the interest, ${money(interest)}.` : `Giving the total value, ${money(P + interest)}, instead of the interest.`, `Using only one year of interest gives ${money(total ? P + yearly : yearly)}.`],
      wrong: [total ? interest : P + interest, total ? P + yearly : yearly, P * rate * n, value + yearly].map((w) => show(w, om)),
      verify: () => {
        let acc = Fr.of(0)
        for (let i = 0; i < n; i++) acc = Fr.add(acc, Fr.mul(Fr.of(P), Fr.fromDecimal(rate / 100)))
        return Fr.eq(Fr.add(acc, Fr.of(total ? P : 0)), Fr.fromDecimal(value))
      },
      params: { P, rate, n, kind: total ? 'simple-total' : 'simple-interest', value },
    }
  }
  const o: NumOpts = { money: true }
  if (d === 2) {
    const rate = r.pick([1.5, 2, 2.5, 3, 4, 5, 6])
    const n = r.int(2, 3)
    const value = P * Math.pow(1 + rate / 100, n)
    const simple = P + (P * rate * n) / 100
    return {
      prompt: `£${P} is invested at ${fmt(rate)}% compound interest per year. Work out the value of the investment after ${n} years. Give your answer to the nearest penny.`,
      ...approx(value, 2, o),
      steps: [`Each year the amount is multiplied by 1 + ${fmt(rate)}/100 = ${fmt(1 + rate / 100)}`, `After ${n} years: ${P} × ${fmt(1 + rate / 100)}${n === 2 ? '²' : '³'}`, `= ${showApprox(value, 2, o)}`],
      why: 'With compound interest each year\'s interest is worked out on the new, larger amount, so the amount is multiplied by the same multiplier every year.',
      mistakes: [`Using simple interest gives ${showApprox(simple, 2, o)}.`, `Giving only the interest, ${showApprox(value - P, 2, o)}, instead of the value of the investment.`],
      wrong: [simple, value - P, P * Math.pow(1 + rate / 100, n - 1), P * Math.pow(1 + rate / 10, n) > 1e7 ? value + 100 : P * (1 + (rate * n) / 10), value + 10].map((w) => showApprox(w, 2, o)),
      verify: () => close(Fr.toNumber(growYears(P, Array.from({ length: n }, () => rate * 10), 1)), value),
      params: { P, rate, n, kind: 'compound', value },
    }
  }
  const thing = r.pick(['car', 'van', 'motorbike', 'tractor', 'machine'])
  if (r.bool()) {
    const rate = r.pick([10, 12, 15, 20, 25])
    const n = 3
    const P2 = P * 5
    const after = P2 * Math.pow(1 - rate / 100, n)
    const value = P2 - after
    return {
      prompt: `A ${thing} is bought for £${P2}. Its value depreciates by ${rate}% each year. Work out how much value the ${thing} has lost after ${n} years. Give your answer to the nearest penny.`,
      ...approx(value, 2, o),
      steps: [`Each year the value is multiplied by 1 − ${rate}/100 = ${fmt(1 - rate / 100)}`, `Value after ${n} years: ${P2} × ${fmt(1 - rate / 100)}³ = ${showApprox(after, 2, o)}`, `Loss in value: £${P2} − ${showApprox(after, 2, o)} = ${showApprox(value, 2, o)}`],
      why: 'Depreciation is a repeated percentage decrease, so the value is multiplied by the same multiplier (less than 1) each year. The loss is the difference from the starting value.',
      mistakes: [`Taking off ${rate}% of the original value each year (${n} × ${rate}% = ${n * rate}%) gives a loss of ${showApprox((P2 * rate * n) / 100, 2, o)}.`, `Giving the value after ${n} years, ${showApprox(after, 2, o)}, instead of the loss.`],
      wrong: [(P2 * rate * n) / 100, after, P2 - P2 * Math.pow(1 - rate / 100, n - 1), value + 100].map((w) => showApprox(w, 2, o)),
      verify: () => close(P2 - Fr.toNumber(growYears(P2, [rate * 10, rate * 10, rate * 10], -1)), value),
      params: { P: P2, rate, n, kind: 'depreciation-loss', value },
    }
  }
  const r1 = r.pick([15, 20, 25, 30])
  const r2 = r.pick([5, 8, 10, 12])
  const P2 = P * 5
  const value = P2 * (1 - r1 / 100) * Math.pow(1 - r2 / 100, 2)
  return {
    prompt: `A ${thing} is bought for £${P2}. Its value depreciates by ${r1}% in the first year and by ${r2}% in each year after that. Work out the value of the ${thing} after 3 years. Give your answer to the nearest penny.`,
    ...approx(value, 2, o),
    steps: [`After year 1: ${P2} × ${fmt(1 - r1 / 100)} = ${showApprox(P2 * (1 - r1 / 100), 2, o)}`, `Years 2 and 3 each multiply by ${fmt(1 - r2 / 100)}: ${fmt(P2 * (1 - r1 / 100), 2)} × ${fmt(1 - r2 / 100)}²`, `= ${showApprox(value, 2, o)}`],
    why: 'Each percentage decrease is applied to the value at the start of that year, so the multipliers for the three years are multiplied together.',
    mistakes: [`Adding the percentages (${r1}% + ${r2}% + ${r2}% = ${r1 + 2 * r2}%) and taking that off once gives ${showApprox(P2 * (1 - (r1 + 2 * r2) / 100), 2, o)}.`, `Applying the ${r2}% decrease only once gives ${showApprox(P2 * (1 - r1 / 100) * (1 - r2 / 100), 2, o)}.`],
    wrong: [P2 * (1 - (r1 + 2 * r2) / 100), P2 * (1 - r1 / 100) * (1 - r2 / 100), P2 * Math.pow(1 - r1 / 100, 3), P2 - value].map((w) => showApprox(w, 2, o)),
    verify: () => close(Fr.toNumber(growYears(P2, [r1 * 10, r2 * 10, r2 * 10], -1)), value),
    params: { P: P2, r1, r2, n: 3, kind: 'depreciation-two-rates', value },
  }
}

/* ---------- proportion equations (Higher) ---------- */

const proportionEquations: Gen = (r, d) => {
  const x1 = r.int(2, 6)
  const x2 = r.int(2, 9)
  need(x1 !== x2)
  if (d === 1) {
    const k = Fr.of(r.int(1, 15), r.pick([1, 1, 2]))
    need(!Fr.eq(k, Fr.of(1)))
    const y1 = Fr.mul(k, Fr.of(x1 * 2))
    const y2 = Fr.mul(k, Fr.of(x2 * 2))
    const X1 = x1 * 2
    const X2 = x2 * 2
    return {
      prompt: `y is directly proportional to x. When x = ${X1}, y = ${Fr.toString(y1)}. Work out the value of y when x = ${X2}.`,
      ...exact(Fr.toNumber(y2), { pre: 'y = ' }),
      steps: [`y = kx, so ${Fr.toString(y1)} = k × ${X1}`, `k = ${Fr.toString(y1)} ÷ ${X1} = ${fmt(Fr.toNumber(k))}`, `When x = ${X2}: y = ${fmt(Fr.toNumber(k))} × ${X2} = ${fmt(Fr.toNumber(y2))}`],
      why: 'Directly proportional means y is always the same multiple of x. Finding that multiple, k, from the given pair gives a formula for any x.',
      mistakes: [`Adding the change in x to y gives ${fmt(Fr.toNumber(y1) + X2 - X1)}.`, `Treating it as inverse proportion gives ${fmt((Fr.toNumber(y1) * X1) / X2, 2)}.`],
      wrong: [Fr.toNumber(y1) + X2 - X1, (Fr.toNumber(y1) * X1) / X2, Fr.toNumber(y2) * 2, Fr.toNumber(k)].map((w) => `y = ${fmt(w, 2)}`),
      verify: () => y1.n * y2.d * X2 === y2.n * y1.d * X1,
      params: { power: 1, inverse: false, x1: X1, y1: Fr.toNumber(y1), x2: X2, value: Fr.toNumber(y2) },
    }
  }
  const n = r.pick([2, 2, 3])
  need(n === 2 || (x1 <= 4 && x2 <= 5))
  const pw = n === 2 ? 'the square of x' : 'the cube of x'
  const xp = n === 2 ? 'x²' : 'x³'
  if (d === 2) {
    const k = r.pick([2, 3, 4, 5, 6, 0.5, 1.5])
    const y1 = k * x1 ** n
    const y2 = k * x2 ** n
    return {
      prompt: `y is directly proportional to ${pw}. When x = ${x1}, y = ${fmt(y1)}. Work out the value of y when x = ${x2}.`,
      ...exact(y2, { pre: 'y = ' }),
      steps: [`y = k${xp}, so ${fmt(y1)} = k × ${x1}${n === 2 ? '²' : '³'} = k × ${x1 ** n}`, `k = ${fmt(y1)} ÷ ${x1 ** n} = ${fmt(k)}`, `When x = ${x2}: y = ${fmt(k)} × ${x2}${n === 2 ? '²' : '³'} = ${fmt(k)} × ${x2 ** n} = ${fmt(y2)}`],
      why: `Here y is a constant multiple of ${xp}, not of x. The constant k is found from the given pair of values and then used with the new x.`,
      mistakes: [`Using y = kx instead of y = k${xp} gives y = ${fmt((y1 / x1) * x2, 2)}.`, `Finding k correctly but forgetting to ${n === 2 ? 'square' : 'cube'} the new x gives y = ${fmt(k * x2, 2)}.`],
      wrong: [(y1 / x1) * x2, k * x2, y2 * x2, (k * x2) ** n].map((w) => `y = ${fmt(w, 2)}`),
      verify: () => close(y1 * x2 ** n, y2 * x1 ** n),
      params: { power: n, inverse: false, x1, y1, x2, value: y2 },
    }
  }
  const power = r.pick([1, 2])
  const k = Fr.lcm(x1 ** power, x2 ** power) * r.int(1, 6)
  const y1 = k / x1 ** power
  const y2 = k / x2 ** power
  const phrase = power === 1 ? 'x' : 'the square of x'
  const den = power === 1 ? 'x' : 'x²'
  return {
    prompt: `y is inversely proportional to ${phrase}. When x = ${x1}, y = ${y1}. Work out the value of y when x = ${x2}.`,
    ...exact(y2, { pre: 'y = ' }),
    steps: [`y = k/${den}, so ${y1} = k ÷ ${x1 ** power}`, `k = ${y1} × ${x1 ** power} = ${k}`, `When x = ${x2}: y = ${k} ÷ ${x2 ** power} = ${y2}`],
    why: `Inversely proportional means y × ${den} is always the same number, k. As x gets bigger, y gets smaller.`,
    mistakes: [`Treating it as direct proportion gives y = ${fmt((y1 / x1 ** power) * x2 ** power, 2)}.`, power === 2 ? `Forgetting to square x gives y = ${fmt((y1 * x1) / x2, 2)}.` : `Dividing ${y1} by ${x1} to find k instead of multiplying.`],
    wrong: [(y1 / x1 ** power) * x2 ** power, power === 2 ? (y1 * x1) / x2 : (y1 * x1 * x1) / (x2 * x2), k, y2 + 1].map((w) => `y = ${fmt(w, 2)}`),
    verify: () => y1 * x1 ** power === y2 * x2 ** power,
    params: { power, inverse: true, x1, y1, x2, value: y2 },
  }
}

/* ---------- unit conversions ---------- */

const SIZES: Record<string, [string, number]> = {
  // unit → [family, size in the family's smallest unit]
  mm: ['length', 1], cm: ['length', 10], m: ['length', 1000], km: ['length', 1000000],
  g: ['mass', 1], kg: ['mass', 1000], tonnes: ['mass', 1000000],
  ml: ['capacity', 1], litres: ['capacity', 1000],
}
// A second, independently written table used only to verify.
const CHECK: Record<string, number> = { mm: 0.001, cm: 0.01, m: 1, km: 1000, g: 0.001, kg: 1, tonnes: 1000, ml: 0.001, litres: 1 }
const PAIRS: [string, string][] = [['km', 'm'], ['m', 'cm'], ['cm', 'mm'], ['m', 'mm'], ['kg', 'g'], ['tonnes', 'kg'], ['litres', 'ml'], ['km', 'cm']]

const unitConversions: Gen = (r, d) => {
  if (d === 1) {
    const [big, small] = r.pick(PAIRS)
    const factor = SIZES[big][1] / SIZES[small][1]
    const inBig = Fr.of(r.int(2, 950), r.pick([10, 100]))
    need(inBig.d !== 1 || inBig.n < 60)
    const inSmall = Fr.mul(inBig, Fr.of(factor))
    const down = r.bool()
    const [from, to, a, b] = down ? [big, small, inBig, inSmall] : [small, big, inSmall, inBig]
    const av = Fr.toNumber(a)
    const bv = Fr.toNumber(b)
    const o: NumOpts = { unit: to }
    return {
      prompt: `Convert ${fmt(av)} ${from} to ${to}.`,
      ...exact(bv, o),
      steps: [`1 ${big} = ${factor} ${small}`, down ? `Changing to a smaller unit, so multiply: ${fmt(av)} × ${factor} = ${fmt(bv)} ${to}` : `Changing to a larger unit, so divide: ${fmt(av)} ÷ ${factor} = ${fmt(bv)} ${to}`],
      why: 'A smaller unit needs more of them to measure the same amount, so multiply when changing to a smaller unit and divide when changing to a larger one.',
      mistakes: [down ? `Dividing instead of multiplying gives ${fmt(av / factor, 8)} ${to}.` : `Multiplying instead of dividing gives ${fmt(av * factor)} ${to}.`, `Using the wrong conversion factor, such as ${factor === 100 ? 1000 : 100}.`],
      wrong: [down ? av / factor : av * factor, down ? av * (factor === 100 ? 1000 : factor / 10) : av / (factor === 100 ? 1000 : factor / 10), bv * 10, bv / 10].map((w) => withUnit(fmt(w, 8), to)),
      verify: () => close(av * CHECK[from], bv * CHECK[to]),
      params: { value: av, from, to, result: bv },
    }
  }
  if (d === 2) {
    const [big, small, linear, dim] = r.pick([['m²', 'cm²', 100, 2], ['cm²', 'mm²', 10, 2], ['m³', 'cm³', 100, 3], ['cm³', 'mm³', 10, 3], ['km²', 'm²', 1000, 2]] as const)
    const factor = linear ** dim
    const inBig = Fr.of(r.int(1, 99), r.pick([1, 10]))
    const inSmall = Fr.mul(inBig, Fr.of(factor))
    const down = r.bool()
    need(down || Fr.toNumber(inBig) >= 0.5)
    const [from, to, a, b] = down ? [big, small, inBig, inSmall] : [small, big, inSmall, inBig]
    const av = Fr.toNumber(a)
    const bv = Fr.toNumber(b)
    const o: NumOpts = { unit: to }
    const lin1 = big.replace(/[²³]/, '')
    const lin2 = small.replace(/[²³]/, '')
    return {
      prompt: `Convert ${fmt(av)} ${from} to ${to}.`,
      ...exact(bv, o),
      steps: [`1 ${lin1} = ${linear} ${lin2}`, `So 1 ${big} = ${Array.from({ length: dim }, () => linear).join(' × ')} = ${factor} ${small}`, down ? `${fmt(av)} × ${factor} = ${fmt(bv)} ${to}` : `${fmt(av)} ÷ ${factor} = ${fmt(bv)} ${to}`],
      why: `${dim === 2 ? 'Area has two dimensions' : 'Volume has three dimensions'}, so the length conversion factor is applied ${dim === 2 ? 'twice' : 'three times'}: the factor is ${linear}${dim === 2 ? '²' : '³'}, not ${linear}.`,
      mistakes: [`Using the length factor ${linear} gives ${fmt(down ? av * linear : av / linear, 8)} ${to}.`, down ? `Dividing instead of multiplying gives ${fmt(av / factor, 10)} ${to}.` : `Multiplying instead of dividing gives ${fmt(av * factor)} ${to}.`],
      wrong: [down ? av * linear : av / linear, down ? av * linear ** (dim === 2 ? 3 : 2) : av / linear ** (dim === 2 ? 3 : 2), down ? av * dim * linear : bv * 10, bv * 2].map((w) => withUnit(fmt(w, 8), to)),
      verify: () => {
        let side = 1
        for (let i = 0; i < dim; i++) side *= CHECK[lin1] / CHECK[lin2]
        return close(av * (down ? side : 1 / side), bv)
      },
      params: { value: av, from, to, result: bv },
    }
  }
  if (r.bool()) {
    const ms = r.int(2, 40)
    const kmh = Fr.toNumber(Fr.mul(Fr.of(ms), Fr.of(36, 10)))
    const toMs = r.bool()
    const o: NumOpts = { unit: toMs ? 'm/s' : 'km/h' }
    const value = toMs ? ms : kmh
    const given = toMs ? kmh : ms
    return {
      prompt: `Convert ${fmt(given)} ${toMs ? 'km/h' : 'm/s'} to ${toMs ? 'm/s' : 'km/h'}.`,
      ...exact(value, o),
      steps: toMs
        ? [`${fmt(kmh)} km in 1 hour is ${fmt(kmh * 1000)} m in 1 hour`, `1 hour = 60 × 60 = 3600 seconds`, `${fmt(kmh * 1000)} ÷ 3600 = ${ms} m/s`]
        : [`${ms} m in 1 second is ${ms} × 3600 = ${ms * 3600} m in 1 hour`, `${ms * 3600} m = ${fmt((ms * 3600) / 1000)} km`, `So the speed is ${fmt(kmh)} km/h`],
      why: 'A speed has a distance unit and a time unit, and both need converting: 1 km = 1000 m and 1 hour = 3600 seconds.',
      mistakes: [toMs ? `Dividing by 60 instead of 3600 gives ${fmt((kmh * 1000) / 60, 1)} m/s.` : `Multiplying by 60 instead of 3600 gives ${fmt((ms * 60) / 1000, 2)} km/h.`, toMs ? `Converting only the distance gives ${fmt(kmh * 1000)} m/s.` : `Converting the wrong way gives ${fmt(ms / 3.6, 2)} km/h.`],
      wrong: (toMs ? [(kmh * 1000) / 60, kmh * 1000, kmh * 3.6, kmh / 60] : [(ms * 60) / 1000, ms / 3.6, ms * 3600, ms * 60]).map((w) => withUnit(fmt(w, 2), toMs ? 'm/s' : 'km/h')),
      verify: () => close(((ms * 60 * 60) / 1000), kmh),
      params: { value: given, from: toMs ? 'km/h' : 'm/s', to: toMs ? 'm/s' : 'km/h', result: value },
    }
  }
  const g = r.int(5, 200) / 10
  const o: NumOpts = { unit: 'kg/m³' }
  const value = g * 1000
  return {
    prompt: `The density of a material is ${fmt(g)} g/cm³. Convert this density to kg/m³.`,
    ...exact(value, o),
    steps: [`1 m³ = 100 × 100 × 100 = 1000000 cm³`, `So 1 m³ of the material has a mass of ${fmt(g)} × 1000000 = ${fmt(g * 1000000)} g`, `${fmt(g * 1000000)} g = ${fmt(value)} kg, so the density is ${fmt(value)} kg/m³`],
    why: 'Both units change: there are 1000000 cm³ in 1 m³ and 1000 g in 1 kg. Multiplying by 1000000 and dividing by 1000 is the same as multiplying by 1000.',
    mistakes: [`Dividing by 1000 because kilograms are bigger than grams gives ${fmt(g / 1000, 5)} kg/m³.`, `Using 100 cm³ in 1 m³ instead of 1000000.`],
    wrong: [g / 1000, g * 100, g * 10, g * 1000000].map((w) => withUnit(fmt(w, 5), 'kg/m³')),
    verify: () => close((g * 100 * 100 * 100) / 1000, value),
    params: { value: g, from: 'g/cm³', to: 'kg/m³', result: value },
  }
}

export const RATIO_TOPICS: TopicDef[] = [
  { id: 'ratio-sharing', name: 'Ratio: simplifying and sharing', area: 'ratio', tier: 'both', summary: 'Simplify ratios and share an amount in a given ratio.', gen: ratioSharing },
  { id: 'direct-proportion', name: 'Direct proportion and best buys', area: 'ratio', tier: 'both', summary: 'Scale costs and recipes with the unitary method and compare value for money.', gen: directProportion },
  { id: 'speed-distance-time', name: 'Speed, distance and time', area: 'ratio', tier: 'both', summary: 'Use the relationship between speed, distance and time, including average speed.', gen: speedDistanceTime },
  { id: 'density', name: 'Density', area: 'ratio', tier: 'both', summary: 'Use the relationship between density, mass and volume.', gen: density },
  { id: 'compound-interest', name: 'Interest and depreciation', area: 'ratio', tier: 'both', summary: 'Work out simple interest, compound interest and depreciation.', gen: compoundInterest },
  { id: 'unit-conversions', name: 'Unit conversions', area: 'ratio', tier: 'both', summary: 'Convert between metric units, including units of area, volume and speed.', gen: unitConversions },
  { id: 'proportion-equations', name: 'Direct and inverse proportion equations', area: 'ratio', tier: 'higher', summary: 'Set up and use equations for direct and inverse proportion, including squares and cubes.', gen: proportionEquations },
]
