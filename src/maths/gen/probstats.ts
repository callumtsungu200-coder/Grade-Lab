/* Probability and statistics topics. Probabilities are exact fractions and
   every answer is confirmed by listing the outcomes and counting them. */

import * as Fr from '../fraction'
import { andList, fmt, list, poly } from '../format'
import { approx, close, exact, isPrime, need, show, showApprox, sum, text, type Gen, type NumOpts } from './helpers'
import type { Rng } from '../rng'
import type { TopicDef } from '../topics'

const COLOURS = ['red', 'blue', 'green', 'yellow', 'white', 'black']
const fs = Fr.toString

interface Bag { colours: string[]; counts: number[]; total: number; items: string[]; text: string }

function makeBag(r: Rng, kinds: number, lo = 2, hi = 9): Bag {
  const colours = r.shuffle(COLOURS).slice(0, kinds)
  const counts = colours.map(() => r.int(lo, hi))
  const items = colours.flatMap((c, i) => Array.from({ length: counts[i] }, () => c))
  return { colours, counts, total: items.length, items, text: andList(colours.map((c, i) => `${counts[i]} ${c}`)) }
}

/** Probability from a list of equally likely outcomes, by counting. */
const countProb = <T>(outcomes: readonly T[], hit: (o: T) => boolean): Fr.Frac => Fr.of(outcomes.filter(hit).length, outcomes.length)
const pairsWith = <T>(items: readonly T[]): [T, T][] => items.flatMap((x) => items.map((y): [T, T] => [x, y]))
const pairsWithout = <T>(items: readonly T[]): [T, T][] => items.flatMap((x, i) => items.filter((_, j) => j !== i).map((y): [T, T] => [x, y]))

/* ---------- single-event probability ---------- */

const DICE_EVENTS: { name: string; test: (n: number) => boolean; listed: (n: number) => boolean }[] = [
  { name: 'a prime number', test: isPrime, listed: (n) => [2, 3, 5, 7, 11, 13, 17, 19].includes(n) },
  { name: 'a multiple of 3', test: (n) => n % 3 === 0, listed: (n) => [3, 6, 9, 12, 15, 18].includes(n) },
  { name: 'a square number', test: (n) => Number.isInteger(Math.sqrt(n)), listed: (n) => [1, 4, 9, 16].includes(n) },
  { name: 'a factor of 12', test: (n) => 12 % n === 0, listed: (n) => [1, 2, 3, 4, 6, 12].includes(n) },
  { name: 'an even number greater than 5', test: (n) => n % 2 === 0 && n > 5, listed: (n) => [6, 8, 10, 12, 14, 16, 18, 20].includes(n) },
  { name: 'a number less than 4', test: (n) => n < 4, listed: (n) => [1, 2, 3].includes(n) },
  { name: 'a multiple of 4', test: (n) => n % 4 === 0, listed: (n) => [4, 8, 12, 16, 20].includes(n) },
]

const singleEvent: Gen = (r, d) => {
  if (d === 1) {
    const bag = makeBag(r, r.int(2, 3))
    const i = r.int(0, bag.colours.length - 1)
    const value = Fr.of(bag.counts[i], bag.total)
    const c = bag.colours[i]
    return {
      prompt: `A bag contains ${bag.text} counters. One counter is taken at random. Work out the probability that it is ${c}. Give your answer as a fraction in its simplest form.`,
      ...exact(value),
      steps: [`Total number of counters = ${bag.counts.join(' + ')} = ${bag.total}`, `Number of ${c} counters = ${bag.counts[i]}`, `P(${c}) = ${bag.counts[i]}/${bag.total}${value.d !== bag.total ? ` = ${fs(value)}` : ''}`],
      why: 'When every counter is equally likely to be picked, the probability is the number of counters you want divided by the total number of counters.',
      mistakes: [`Comparing ${c} with the other counters instead of with the total gives ${fs(Fr.of(bag.counts[i], bag.total - bag.counts[i]))}.`, `Writing 1/${bag.colours.length} because there are ${bag.colours.length} colours, which ignores how many of each there are.`],
      wrong: [fs(Fr.of(bag.counts[i], bag.total - bag.counts[i])), fs(Fr.of(1, bag.colours.length)), fs(Fr.of(bag.total - bag.counts[i], bag.total)), fs(Fr.of(1, bag.counts[i])), fs(Fr.of(bag.counts[i] + 1, bag.total + 1))],
      verify: () => Fr.eq(countProb(bag.items, (x) => x === c), value),
      params: { counts: bag.counts, index: i, kind: 'colour' },
    }
  }
  if (d === 2) {
    if (r.bool()) {
      const bag = makeBag(r, 3)
      const not = r.bool()
      const i = r.int(0, 2)
      const j = (i + 1) % 3
      const hit = (x: string): boolean => (not ? x !== bag.colours[i] : x === bag.colours[i] || x === bag.colours[j])
      const wanted = not ? bag.total - bag.counts[i] : bag.counts[i] + bag.counts[j]
      const value = Fr.of(wanted, bag.total)
      const label = not ? `not ${bag.colours[i]}` : `${bag.colours[i]} or ${bag.colours[j]}`
      return {
        prompt: `A bag contains ${bag.text} counters. One counter is taken at random. Work out the probability that it is ${label}. Give your answer as a fraction in its simplest form.`,
        ...exact(value),
        steps: [`Total number of counters = ${bag.counts.join(' + ')} = ${bag.total}`, not ? `Counters that are not ${bag.colours[i]}: ${bag.total} − ${bag.counts[i]} = ${wanted}` : `Counters that are ${label}: ${bag.counts[i]} + ${bag.counts[j]} = ${wanted}`, `P(${label}) = ${wanted}/${bag.total}${value.d !== bag.total ? ` = ${fs(value)}` : ''}`],
        why: not ? 'An event either happens or it does not, so P(not A) = 1 − P(A).' : 'A counter cannot be two colours at once, so the two events cannot both happen and their counts are added.',
        mistakes: [not ? `Giving P(${bag.colours[i]}) = ${fs(Fr.of(bag.counts[i], bag.total))} instead.` : `Multiplying the two probabilities instead of adding them gives ${fs(Fr.of(bag.counts[i] * bag.counts[j], bag.total * bag.total))}.`, `Using the number of colours instead of the number of counters.`],
        wrong: [not ? fs(Fr.of(bag.counts[i], bag.total)) : fs(Fr.of(bag.counts[i] * bag.counts[j], bag.total * bag.total)), fs(Fr.of(not ? 2 : 2, 3)), fs(Fr.of(bag.total - wanted, bag.total)), fs(Fr.of(wanted, bag.total + 1)), fs(Fr.of(1, wanted))],
        verify: () => Fr.eq(countProb(bag.items, hit), value),
        params: { counts: bag.counts, index: i, kind: not ? 'not' : 'or' },
      }
    }
    const sides = r.pick([6, 8, 10, 12, 20])
    const ev = r.pick(DICE_EVENTS)
    const faces = Array.from({ length: sides }, (_, i) => i + 1)
    const hits = faces.filter(ev.test)
    need(hits.length >= 1 && hits.length < sides)
    const value = Fr.of(hits.length, sides)
    return {
      prompt: `A fair ${sides}-sided dice is numbered from 1 to ${sides}. The dice is rolled once. Work out the probability that it lands on ${ev.name}. Give your answer as a fraction in its simplest form.`,
      ...exact(value),
      steps: [`There are ${sides} equally likely outcomes`, `The outcomes that count: ${list(hits)} (${hits.length} of them)`, `Probability = ${hits.length}/${sides}${value.d !== sides ? ` = ${fs(value)}` : ''}`],
      why: 'Each face of a fair dice is equally likely, so the probability is the number of faces that satisfy the condition divided by the number of faces.',
      mistakes: [ev.name === 'a prime number' ? 'Counting 1 as a prime number. 1 is not prime.' : `Missing one of the outcomes gives ${fs(Fr.of(Math.max(1, hits.length - 1), sides))}.`, `Giving the number of outcomes, ${hits.length}, instead of a probability.`],
      wrong: [fs(Fr.of(hits.length + 1, sides)), fs(Fr.of(Math.max(1, hits.length - 1), sides)), fs(Fr.of(sides - hits.length, sides)), fs(Fr.of(1, sides)), fs(Fr.of(hits.length, sides + 1))],
      verify: () => {
        let count = 0
        for (let n = 1; n <= sides; n++) if (ev.listed(n)) count++
        return count === hits.length && Fr.eq(Fr.of(count, sides), value)
      },
      params: { sides, event: ev.name, hits },
    }
  }
  if (r.bool()) {
    const total = r.pick([20, 40, 50, 60, 80, 100, 200])
    const pa = r.int(2, 9) * 5
    const pb = r.int(2, 9) * 5
    const rest = 100 - pa - pb
    need(rest >= 5)
    const [c1, c2, c3] = r.shuffle(COLOURS)
    const value = (total * rest) / 100
    need(Number.isInteger(value))
    return {
      prompt: `A bag contains ${total} counters. Each counter is ${c1}, ${c2} or ${c3}. One counter is taken at random. The probability that it is ${c1} is ${fmt(pa / 100)} and the probability that it is ${c2} is ${fmt(pb / 100)}. Work out the number of ${c3} counters in the bag.`,
      ...exact(value),
      steps: [`The probabilities add up to 1: P(${c3}) = 1 − ${fmt(pa / 100)} − ${fmt(pb / 100)} = ${fmt(rest / 100)}`, `Number of ${c3} counters = ${fmt(rest / 100)} × ${total}`, `= ${value}`],
      why: 'The counter must be one of the three colours, so the three probabilities add up to 1. A probability multiplied by the total gives the number of counters.',
      mistakes: [`Giving the probability ${fmt(rest / 100)} instead of the number of counters.`, `Working out the number that are not ${c3}, ${total - value}.`],
      wrong: [fmt(rest / 100), fmt(total - value), fmt((total * pa) / 100), fmt((total * pb) / 100), fmt(rest)],
      verify: () => {
        const counts = [(total * pa) / 100, (total * pb) / 100, value]
        return counts.every(Number.isInteger) && sum(counts) === total && Fr.eq(Fr.of(counts[0], total), Fr.of(pa, 100)) && Fr.eq(Fr.of(counts[1], total), Fr.of(pb, 100))
      },
      params: { total, pa: pa / 100, pb: pb / 100, value, kind: 'missing-count' },
    }
  }
  const target = r.pick([Fr.of(1, 2), Fr.of(2, 3), Fr.of(3, 4), Fr.of(3, 5), Fr.of(4, 5), Fr.of(5, 6)])
  const m = r.int(2, 6)
  const finalRed = target.n * m
  const blue = (target.d - target.n) * m
  const red = r.int(1, finalRed - 1)
  const value = finalRed - red
  const [c1, c2] = r.shuffle(COLOURS)
  return {
    prompt: `A bag contains ${red} ${c1} counter${red === 1 ? '' : 's'} and ${blue} ${c2} counter${blue === 1 ? '' : 's'}. More ${c1} counters are added to the bag until the probability of taking a ${c1} counter at random is ${fs(target)}. Work out how many ${c1} counters are added.`,
    ...exact(value),
    steps: [`P(${c2}) at the end = 1 − ${fs(target)} = ${fs(Fr.sub(Fr.of(1), target))}`, `The ${blue} ${c2} counter${blue === 1 ? ' is' : 's are'} ${fs(Fr.sub(Fr.of(1), target))} of the final total, so the final total is ${blue} ÷ ${fs(Fr.sub(Fr.of(1), target))} = ${finalRed + blue}`, `Final number of ${c1} counters = ${finalRed + blue} − ${blue} = ${finalRed}`, `Number added = ${finalRed} − ${red} = ${value}`],
    why: 'Adding counters of one colour leaves the number of the other colour unchanged, so that fixed number and its final probability give the final total.',
    mistakes: [`Finding ${fs(target)} of the original total, ${fmt(Fr.toNumber(Fr.mul(target, Fr.of(red + blue))), 2)}, which ignores that the total changes.`, `Giving the final number of ${c1} counters, ${finalRed}, instead of the number added.`],
    wrong: [fmt(Math.round(Fr.toNumber(Fr.mul(target, Fr.of(red + blue))))), fmt(finalRed), fmt(finalRed + blue), fmt(value + 1), fmt(value + 2)],
    verify: () => {
      const works: number[] = []
      for (let x = 0; x <= 300; x++) if ((red + x) * target.d === target.n * (red + blue + x)) works.push(x)
      return works.length === 1 && works[0] === value
    },
    params: { red, blue, target: [target.n, target.d], value, kind: 'add-counters' },
  }
}

/* ---------- relative frequency and expected outcomes ---------- */

const relativeFrequency: Gen = (r, d) => {
  if (d === 1) {
    const p = r.int(1, 18) * 5
    const n = r.pick([20, 40, 60, 80, 100, 200, 300, 400, 500])
    const value = (n * p) / 100
    need(Number.isInteger(value))
    const [what, verb, outcome] = r.pick([['a biased coin', 'thrown', 'lands on heads'], ['a spinner', 'spun', 'lands on red'], ['a seed', 'planted', 'grows'], ['a biased dice', 'rolled', 'lands on a six']] as const)
    const plural = what === 'a seed' ? `${n} seeds are ${verb}` : `${what.replace(/^a /, 'The ')} is ${verb} ${n} times`
    return {
      prompt: `The probability that ${what} ${outcome} is ${fmt(p / 100)}. ${plural}. Work out the expected number of times that ${what === 'a seed' ? 'a seed' : 'it'} ${outcome}.`,
      ...exact(value),
      steps: [`Expected number = probability × number of trials`, `${fmt(p / 100)} × ${n} = ${value}`],
      why: 'A probability is the fraction of trials on which the outcome is expected in the long run, so multiplying by the number of trials gives the expected count.',
      mistakes: [`Dividing the number of trials by the probability gives ${fmt(n / (p / 100), 1)}.`, `Using the probability as a percentage without converting gives ${fmt(n * p)}.`],
      wrong: [fmt(n / (p / 100), 1), fmt(n * p), fmt(n - value), fmt(value / 10), fmt(value + 5)],
      verify: () => {
        let total = Fr.of(0)
        for (let i = 0; i < n / 20; i++) total = Fr.add(total, Fr.of(p * 20, 100))
        return Fr.eq(total, Fr.of(value))
      },
      params: { p: p / 100, n, value },
    }
  }
  if (d === 2) {
    const n = r.pick([20, 40, 50, 60, 80, 120, 150, 200])
    const k = r.int(3, n - 3)
    const value = Fr.of(k, n)
    need(value.d !== n && value.d !== 1)
    const [thing, verb, outcome] = r.pick([['A spinner', 'spun', 'lands on red'], ['A drawing pin', 'dropped', 'lands point up'], ['A biased coin', 'thrown', 'lands on tails'], ['A dice', 'rolled', 'lands on a four']] as const)
    return {
      prompt: `${thing} is ${verb} ${n} times. It ${outcome} ${k} times. Work out an estimate for the probability that it ${outcome} on the next go. Give your answer as a fraction in its simplest form.`,
      ...exact(value),
      steps: [`Relative frequency = number of times it happened ÷ number of trials`, `${k} ÷ ${n} = ${k}/${n}`, `In simplest form: ${fs(value)}`],
      why: 'When outcomes are not known to be equally likely, the best estimate of a probability is the relative frequency from an experiment.',
      mistakes: [`Dividing the trials by the successes gives ${fs(Fr.of(n, k))}, which is greater than 1 and cannot be a probability.`, `Comparing with the times it did not happen gives ${fs(Fr.of(k, n - k))}.`],
      wrong: [fs(Fr.of(n, k)), fs(Fr.of(k, n - k)), fs(Fr.of(n - k, n)), fs(Fr.of(1, 2)), fs(Fr.of(k + 1, n))],
      verify: () => {
        const results = Array.from({ length: n }, (_, i) => i < k)
        return Fr.eq(countProb(results, (x) => x), value)
      },
      params: { n, k },
    }
  }
  const cols = r.shuffle(COLOURS).slice(0, 3)
  const scale = r.pick([4, 5, 6, 8, 10, 12, 15])
  const n = r.pick([20, 25, 30, 40, 50, 60])
  const first = r.int(3, n - 8)
  const second = r.int(3, n - first - 3)
  const counts = [first, second, n - first - second]
  const i = r.int(0, 2)
  const future = n * scale
  const value = counts[i] * scale
  return {
    prompt: `A spinner has ${cols[0]}, ${cols[1]} and ${cols[2]} sections. It is spun ${n} times. It lands on ${cols[0]} ${counts[0]} times, on ${cols[1]} ${counts[1]} times and on ${cols[2]} ${counts[2]} times. The spinner is then spun ${future} times. Work out an estimate for the number of times it lands on ${cols[i]}.`,
    ...exact(value),
    steps: [`Relative frequency of ${cols[i]} = ${counts[i]}/${n}`, `Expected number in ${future} spins = ${counts[i]}/${n} × ${future}`, `${future} ÷ ${n} = ${scale}, and ${counts[i]} × ${scale} = ${value}`],
    why: 'The experiment gives an estimate of the probability. Multiplying that estimate by the new number of spins gives the expected number of times.',
    mistakes: [`Assuming the three colours are equally likely gives ${fmt(future / 3, 1)}.`, `Multiplying the count by the number of spins without dividing by ${n} gives ${counts[i] * future}.`],
    wrong: [fmt(future / 3, 1), fmt(counts[i] * future), fmt(counts[i] + (future - n)), fmt(value + scale), fmt(future - value)],
    verify: () => value * n === counts[i] * future && sum(counts.map((c) => (c * future) / n)) === future,
    params: { counts, n, future, index: i, value },
  }
}

/* ---------- independent and combined events ---------- */

const combinedEvents: Gen = (r, d) => {
  if (d === 1) {
    if (r.bool()) {
      const p1 = r.int(1, 9)
      const p2 = r.int(1, 9)
      const [e1, e2] = r.shuffle(['the bus is late', 'the train is late', 'it rains', 'the shop is busy', 'the lift is broken']).slice(0, 2)
      const value = Fr.of(p1 * p2, 100)
      return {
        prompt: `On any day, the probability that ${e1} is ${fmt(p1 / 10)} and the probability that ${e2} is ${fmt(p2 / 10)}. The two events are independent. Work out the probability that both happen on the same day.`,
        ...exact(Fr.toNumber(value)),
        steps: [`For independent events, P(A and B) = P(A) × P(B)`, `${fmt(p1 / 10)} × ${fmt(p2 / 10)} = ${fmt(Fr.toNumber(value))}`],
        why: 'Independent events do not affect each other, so the second happens on the same fraction of the days on which the first happens: multiply.',
        mistakes: [`Adding the probabilities gives ${fmt((p1 + p2) / 10)}.`, `Misplacing the decimal point gives ${fmt((p1 * p2) / 10)}.`],
        wrong: [fmt((p1 + p2) / 10), fmt((p1 * p2) / 10), fmt((p1 + p2) / 20), fmt(Fr.toNumber(value) + 0.1), fmt(Math.abs(p1 - p2) / 10 || 0.05)],
        verify: () => {
          const grid = pairsWith(Array.from({ length: 10 }, (_, i) => i))
          return Fr.eq(countProb(grid, ([a, b]) => a < p1 && b < p2), value)
        },
        params: { p1: p1 / 10, p2: p2 / 10, kind: 'both' },
      }
    }
    const sides = r.pick([6, 8, 10])
    const t = r.int(1, sides - 2)
    const coin = r.pick(['heads', 'tails'])
    const outcomes = ['heads', 'tails'].flatMap((c) => Array.from({ length: sides }, (_, i): [string, number] => [c, i + 1]))
    const value = countProb(outcomes, ([c, n]) => c === coin && n > t)
    return {
      prompt: `A fair coin is thrown and a fair ${sides}-sided dice numbered 1 to ${sides} is rolled. Work out the probability of getting ${coin} and a number greater than ${t}. Give your answer as a fraction in its simplest form.`,
      ...exact(value),
      steps: [`P(${coin}) = 1/2`, `P(number greater than ${t}) = ${sides - t}/${sides}`, `The events are independent, so multiply: 1/2 × ${sides - t}/${sides} = ${sides - t}/${2 * sides}${value.d !== 2 * sides ? ` = ${fs(value)}` : ''}`],
      why: 'The coin and the dice do not affect each other. There are 2 × ' + sides + ' equally likely combined outcomes, and multiplying the probabilities counts the ones wanted.',
      mistakes: [`Adding the probabilities gives ${fs(Fr.add(Fr.of(1, 2), Fr.of(sides - t, sides)))}.`, `Including ${t} itself ("greater than" does not include it) gives ${fs(Fr.of(sides - t + 1, 2 * sides))}.`],
      wrong: [fs(Fr.add(Fr.of(1, 2), Fr.of(sides - t, sides))), fs(Fr.of(sides - t + 1, 2 * sides)), fs(Fr.of(sides - t, sides)), fs(Fr.of(1, 2 * sides)), fs(Fr.of(sides - t, sides + 2))],
      verify: () => Fr.eq(Fr.mul(Fr.of(1, 2), Fr.of(sides - t, sides)), value),
      params: { sides, t, kind: 'coin-dice' },
    }
  }
  if (d === 2) {
    const bag = makeBag(r, 2)
    const [c1, c2] = bag.colours
    const [n1, n2] = bag.counts
    const k = r.int(0, 2)
    const hit = ([a, b]: [string, string]): boolean => (k === 0 ? a === c1 && b === c1 : k === 1 ? a !== b : a === b)
    const value = k === 0 ? Fr.of(n1 * n1, bag.total ** 2) : k === 1 ? Fr.of(2 * n1 * n2, bag.total ** 2) : Fr.of(n1 * n1 + n2 * n2, bag.total ** 2)
    const label = k === 0 ? `both counters are ${c1}` : k === 1 ? 'the two counters are different colours' : 'the two counters are the same colour'
    const T = bag.total
    return {
      prompt: `A bag contains ${bag.text} counters. A counter is taken at random, its colour is noted and it is put back. A second counter is then taken at random. Work out the probability that ${label}. Give your answer as a fraction in its simplest form.`,
      ...exact(value),
      steps:
        k === 0
          ? [`P(${c1}) on each pick = ${n1}/${T}, because the counter is replaced`, `P(both ${c1}) = ${n1}/${T} × ${n1}/${T} = ${n1 * n1}/${T * T}`, `In simplest form: ${fs(value)}`]
          : k === 1
            ? [`P(${c1} then ${c2}) = ${n1}/${T} × ${n2}/${T} = ${n1 * n2}/${T * T}`, `P(${c2} then ${c1}) = ${n2}/${T} × ${n1}/${T} = ${n1 * n2}/${T * T}`, `Add the two routes: ${2 * n1 * n2}/${T * T}`, `In simplest form: ${fs(value)}`]
            : [`P(both ${c1}) = ${n1}/${T} × ${n1}/${T} = ${n1 * n1}/${T * T}`, `P(both ${c2}) = ${n2}/${T} × ${n2}/${T} = ${n2 * n2}/${T * T}`, `Add the two routes: ${n1 * n1 + n2 * n2}/${T * T}`, `In simplest form: ${fs(value)}`],
      why: 'Because the first counter is put back, the two picks are independent. Multiply along each route of the tree and add the routes that give the wanted result.',
      mistakes: [k === 1 ? `Counting only one order (${c1} then ${c2}) gives ${fs(Fr.of(n1 * n2, T * T))}.` : `Adding the probabilities along a route instead of multiplying gives ${fs(Fr.of(2 * n1, T))}.`, `Reducing the total for the second pick, as if the counter were not replaced.`],
      wrong: [fs(Fr.of(n1 * n2, T * T)), fs(Fr.of(n1 * (n1 - 1), T * (T - 1))), fs(Fr.of(n1, T)), fs(Fr.sub(Fr.of(1), value)), fs(Fr.of(2 * n1, 2 * T + 1))],
      verify: () => Fr.eq(countProb(pairsWith(bag.items), hit), value),
      params: { counts: bag.counts, replace: true, kind: k === 0 ? 'both-first' : k === 1 ? 'different' : 'same' },
    }
  }
  if (r.bool()) {
    const p1 = r.int(1, 8)
    const p2 = r.int(1, 8)
    const [e1, e2] = r.pick([['Saturday', 'Sunday'], ['Monday', 'Tuesday'], ['the first day', 'the second day']] as const)
    const value = Fr.sub(Fr.of(1), Fr.of((10 - p1) * (10 - p2), 100))
    return {
      prompt: `The probability that it rains on ${e1} is ${fmt(p1 / 10)}. The probability that it rains on ${e2} is ${fmt(p2 / 10)}. The two events are independent. Work out the probability that it rains on at least one of the two days.`,
      ...exact(Fr.toNumber(value)),
      steps: [`P(no rain on ${e1}) = 1 − ${fmt(p1 / 10)} = ${fmt((10 - p1) / 10)} and P(no rain on ${e2}) = 1 − ${fmt(p2 / 10)} = ${fmt((10 - p2) / 10)}`, `P(no rain on either day) = ${fmt((10 - p1) / 10)} × ${fmt((10 - p2) / 10)} = ${fmt(((10 - p1) * (10 - p2)) / 100)}`, `P(at least one) = 1 − ${fmt(((10 - p1) * (10 - p2)) / 100)} = ${fmt(Fr.toNumber(value))}`],
      why: '"At least one" covers every outcome except "none", so it is quicker to find the probability of none and subtract it from 1.',
      mistakes: [`Adding the two probabilities gives ${fmt((p1 + p2) / 10)}, which counts the days when it rains on both twice.`, `Giving P(rain on both days) = ${fmt((p1 * p2) / 100)}.`],
      wrong: [fmt((p1 + p2) / 10), fmt((p1 * p2) / 100), fmt(((10 - p1) * (10 - p2)) / 100), fmt(Fr.toNumber(value) - 0.1 > 0 ? Fr.toNumber(value) - 0.1 : 0.05), fmt((p1 + p2) / 20)],
      verify: () => {
        const grid = pairsWith(Array.from({ length: 10 }, (_, i) => i))
        return Fr.eq(countProb(grid, ([a, b]) => a < p1 || b < p2), value)
      },
      params: { p1: p1 / 10, p2: p2 / 10, kind: 'at-least-one' },
    }
  }
  const k = r.int(0, 2)
  const faces = [1, 2, 3, 4, 5, 6]
  const rolls = pairsWith(faces)
  const target = k === 0 ? r.int(4, 10) : k === 1 ? r.int(8, 11) : 0
  const hit = ([a, b]: [number, number]): boolean => (k === 0 ? a + b === target : k === 1 ? a + b >= target : (a * b) % 2 === 1)
  const count = rolls.filter(hit).length
  const value = Fr.of(count, 36)
  const label = k === 0 ? `the total of the two scores is ${target}` : k === 1 ? `the total of the two scores is ${target} or more` : 'the product of the two scores is odd'
  const listed = rolls.filter(hit).map(([a, b]) => `(${a}, ${b})`)
  return {
    prompt: `Two fair six-sided dice, each numbered 1 to 6, are rolled. Work out the probability that ${label}. Give your answer as a fraction in its simplest form.`,
    ...exact(value),
    steps: [`There are 6 × 6 = 36 equally likely outcomes`, `Outcomes that count: ${listed.length <= 10 ? listed.join(', ') : `${listed.slice(0, 6).join(', ')} and so on`} (${count} of them)`, `Probability = ${count}/36${value.d !== 36 ? ` = ${fs(value)}` : ''}`],
    why: 'Each of the 36 ordered pairs of scores is equally likely. Listing them systematically, for example in a grid, makes sure none is missed or counted twice.',
    mistakes: [`Treating (a, b) and (b, a) as the same outcome, which undercounts.`, `Using 12 as the number of outcomes (6 + 6) instead of 36 gives ${fs(Fr.of(count, 12))}.`],
    wrong: [fs(Fr.of(count, 12)), fs(Fr.of(Math.ceil(count / 2), 36)), fs(Fr.of(count + 1, 36)), fs(Fr.of(1, 6)) === fs(value) ? '1/12' : '1/6', fs(Fr.of(count, 30))],
    verify: () => {
      let c = 0
      for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (k === 0 ? a + b === target : k === 1 ? a + b >= target : a % 2 === 1 && b % 2 === 1) c++
      return c === count
    },
    params: { kind: k === 0 ? 'sum' : k === 1 ? 'sum-at-least' : 'product-odd', target },
  }
}

/* ---------- conditional probability without replacement (Higher) ---------- */

const conditionalProbability: Gen = (r, d) => {
  const kinds = d === 3 ? 3 : 2
  const bag = makeBag(r, kinds, 2, 7)
  const T = bag.total
  const [c1, c2] = bag.colours
  const [n1, n2] = bag.counts
  const base = `A bag contains ${bag.text} counters. Two counters are taken at random, one after the other, without replacement.`
  const without = pairsWithout(bag.items)
  const why = 'The first counter is not put back, so there is one fewer counter for the second pick and the second probability depends on what was taken first.'
  if (d === 1) {
    const value = Fr.of(n1 * (n1 - 1), T * (T - 1))
    return {
      prompt: `${base} Work out the probability that both counters are ${c1}. Give your answer as a fraction in its simplest form.`,
      ...exact(value),
      steps: [`P(first is ${c1}) = ${n1}/${T}`, `One ${c1} counter has gone, so P(second is ${c1}) = ${n1 - 1}/${T - 1}`, `Multiply: ${n1}/${T} × ${n1 - 1}/${T - 1} = ${n1 * (n1 - 1)}/${T * (T - 1)}`, `In simplest form: ${fs(value)}`],
      why,
      mistakes: [`Using the same probability twice, as if the counter were replaced, gives ${fs(Fr.of(n1 * n1, T * T))}.`, `Reducing the total but not the number of ${c1} counters gives ${fs(Fr.of(n1 * n1, T * (T - 1)))}.`],
      wrong: [fs(Fr.of(n1 * n1, T * T)), fs(Fr.of(n1 * n1, T * (T - 1))), fs(Fr.of(2 * n1 - 1, 2 * T - 1)), fs(Fr.of(n1, T)), fs(Fr.of(n1 - 1, T - 1))],
      verify: () => Fr.eq(countProb(without, ([a, b]) => a === c1 && b === c1), value),
      params: { counts: bag.counts, replace: false, kind: 'both-first' },
    }
  }
  if (d === 2) {
    const same = r.bool()
    const value = same ? Fr.of(n1 * (n1 - 1) + n2 * (n2 - 1), T * (T - 1)) : Fr.of(2 * n1 * n2, T * (T - 1))
    return {
      prompt: `${base} Work out the probability that the two counters are ${same ? 'the same colour' : 'different colours'}. Give your answer as a fraction in its simplest form.`,
      ...exact(value),
      steps: same
        ? [`P(${c1} then ${c1}) = ${n1}/${T} × ${n1 - 1}/${T - 1} = ${n1 * (n1 - 1)}/${T * (T - 1)}`, `P(${c2} then ${c2}) = ${n2}/${T} × ${n2 - 1}/${T - 1} = ${n2 * (n2 - 1)}/${T * (T - 1)}`, `Add the two routes: ${n1 * (n1 - 1) + n2 * (n2 - 1)}/${T * (T - 1)}`, `In simplest form: ${fs(value)}`]
        : [`P(${c1} then ${c2}) = ${n1}/${T} × ${n2}/${T - 1} = ${n1 * n2}/${T * (T - 1)}`, `P(${c2} then ${c1}) = ${n2}/${T} × ${n1}/${T - 1} = ${n1 * n2}/${T * (T - 1)}`, `Add the two routes: ${2 * n1 * n2}/${T * (T - 1)}`, `In simplest form: ${fs(value)}`],
      why: why + ' Each route through the tree is multiplied along its branches, and the routes that fit are added.',
      mistakes: [same ? `Working as if the counter were replaced gives ${fs(Fr.of(n1 * n1 + n2 * n2, T * T))}.` : `Counting only one order gives ${fs(Fr.of(n1 * n2, T * (T - 1)))}.`, same ? `Finding only one colour's route, ${fs(Fr.of(n1 * (n1 - 1), T * (T - 1)))}.` : `Working as if the counter were replaced gives ${fs(Fr.of(2 * n1 * n2, T * T))}.`],
      wrong: [same ? fs(Fr.of(n1 * n1 + n2 * n2, T * T)) : fs(Fr.of(n1 * n2, T * (T - 1))), same ? fs(Fr.of(n1 * (n1 - 1), T * (T - 1))) : fs(Fr.of(2 * n1 * n2, T * T)), fs(Fr.sub(Fr.of(1), value)), fs(Fr.of(1, 2)), fs(Fr.of(n1, T))],
      verify: () => Fr.eq(countProb(without, ([a, b]) => (same ? a === b : a !== b)), value),
      params: { counts: bag.counts, replace: false, kind: same ? 'same' : 'different' },
    }
  }
  const n3 = bag.counts[2]
  if (r.bool()) {
    const top = n1 * (n1 - 1) + n2 * (n2 - 1) + n3 * (n3 - 1)
    const value = Fr.of(top, T * (T - 1))
    return {
      prompt: `${base} Work out the probability that the two counters are the same colour. Give your answer as a fraction in its simplest form.`,
      ...exact(value),
      steps: [...bag.colours.map((c, i) => `P(both ${c}) = ${bag.counts[i]}/${T} × ${bag.counts[i] - 1}/${T - 1} = ${bag.counts[i] * (bag.counts[i] - 1)}/${T * (T - 1)}`), `Add the three routes: ${top}/${T * (T - 1)}`, `In simplest form: ${fs(value)}`],
      why: why + ' "The same colour" can happen in three separate ways, one for each colour, so the three probabilities are added.',
      mistakes: [`Working as if the counter were replaced gives ${fs(Fr.of(n1 * n1 + n2 * n2 + n3 * n3, T * T))}.`, `Finding the probability for only one of the colours.`],
      wrong: [fs(Fr.of(n1 * n1 + n2 * n2 + n3 * n3, T * T)), fs(Fr.of(n1 * (n1 - 1), T * (T - 1))), fs(Fr.sub(Fr.of(1), value)), fs(Fr.of(1, 3)), fs(Fr.of(top + 2, T * (T - 1)))],
      verify: () => Fr.eq(countProb(without, ([a, b]) => a === b), value),
      params: { counts: bag.counts, replace: false, kind: 'same' },
    }
  }
  const others = T - n1
  const value = Fr.sub(Fr.of(1), Fr.of(others * (others - 1), T * (T - 1)))
  return {
    prompt: `${base} Work out the probability that at least one of the two counters is ${c1}. Give your answer as a fraction in its simplest form.`,
    ...exact(value),
    steps: [`There are ${T} − ${n1} = ${others} counters that are not ${c1}`, `P(neither is ${c1}) = ${others}/${T} × ${others - 1}/${T - 1} = ${others * (others - 1)}/${T * (T - 1)}`, `P(at least one ${c1}) = 1 − ${others * (others - 1)}/${T * (T - 1)} = ${T * (T - 1) - others * (others - 1)}/${T * (T - 1)}`, `In simplest form: ${fs(value)}`],
    why: '"At least one" is everything except "none". ' + why,
    mistakes: [`Giving P(both ${c1}) = ${fs(Fr.of(n1 * (n1 - 1), T * (T - 1)))} instead.`, `Working as if the counter were replaced gives ${fs(Fr.sub(Fr.of(1), Fr.of(others * others, T * T)))}.`],
    wrong: [fs(Fr.of(n1 * (n1 - 1), T * (T - 1))), fs(Fr.sub(Fr.of(1), Fr.of(others * others, T * T))), fs(Fr.of(others * (others - 1), T * (T - 1))), fs(Fr.of(n1, T)), fs(Fr.of(2 * n1, T))],
    verify: () => Fr.eq(countProb(without, ([a, b]) => a === c1 || b === c1), value),
    params: { counts: bag.counts, replace: false, kind: 'at-least-one' },
  }
}

/* ---------- averages and range ---------- */

const sorted = (xs: readonly number[]): number[] => xs.slice().sort((a, b) => a - b)
const median = (xs: readonly number[]): number => {
  const s = sorted(xs)
  return s.length % 2 === 1 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2
}

const averagesRange: Gen = (r, d) => {
  if (d === 1) {
    const n = r.int(5, 7)
    const data = Array.from({ length: n }, () => r.int(1, 20))
    const k = r.int(0, 2)
    if (k === 0) {
      // Nudge the last value so that the mean is a whole number.
      data[n - 1] += (n - (sum(data) % n)) % n
      const total = sum(data)
      const value = total / n
      return {
        prompt: `Work out the mean of these numbers: ${list(data)}`,
        ...exact(value),
        steps: [`Add the numbers: ${data.join(' + ')} = ${total}`, `Divide by how many there are: ${total} ÷ ${n} = ${value}`],
        why: 'The mean shares the total equally between all the values.',
        mistakes: [`Giving the median, ${fmt(median(data))}, instead of the mean.`, `Dividing by the wrong number of values gives ${fmt(total / (n - 1), 2)}.`],
        wrong: [fmt(median(data)), fmt(total / (n - 1), 2), fmt(total), fmt(value + 1), fmt(Math.max(...data) - Math.min(...data))],
        verify: () => {
          let acc = 0
          for (const x of data) acc += x
          return acc === value * data.length
        },
        params: { data, stat: 'mean', value },
      }
    }
    if (k === 1) {
      const value = Math.max(...data) - Math.min(...data)
      return {
        prompt: `Work out the range of these numbers: ${list(data)}`,
        ...exact(value),
        steps: [`Largest value = ${Math.max(...data)}`, `Smallest value = ${Math.min(...data)}`, `Range = ${Math.max(...data)} − ${Math.min(...data)} = ${value}`],
        why: 'The range measures how spread out the data is: the difference between the largest and smallest values.',
        mistakes: [`Subtracting the first number from the last without finding the largest and smallest gives ${fmt(Math.abs(data[n - 1] - data[0]))}.`, `Writing "${Math.min(...data)} to ${Math.max(...data)}" instead of a single number.`],
        wrong: [fmt(Math.abs(data[n - 1] - data[0])), fmt(Math.max(...data)), fmt(Math.max(...data) + Math.min(...data)), fmt(median(data)), fmt(value + 1)],
        verify: () => sorted(data)[n - 1] - sorted(data)[0] === value,
        params: { data, stat: 'range', value },
      }
    }
    const counts = new Map<number, number>()
    for (const x of data) counts.set(x, (counts.get(x) ?? 0) + 1)
    const best = Math.max(...counts.values())
    const modes = [...counts.entries()].filter(([, c]) => c === best).map(([x]) => x)
    need(best >= 2 && modes.length === 1)
    return {
      prompt: `Write down the mode of these numbers: ${list(data)}`,
      ...exact(modes[0]),
      steps: [`Count how often each number appears`, `${modes[0]} appears ${best} times, more than any other number`, `Mode = ${modes[0]}`],
      why: 'The mode is the value that occurs most often.',
      mistakes: [`Giving how many times it appears, ${best}, instead of the number itself.`, `Giving the median, ${fmt(median(data))}, or the largest number, ${Math.max(...data)}.`],
      wrong: [fmt(best), fmt(median(data)), fmt(Math.max(...data)), fmt(sum(data) / n, 1), fmt(Math.min(...data))],
      verify: () => data.every((x) => x === modes[0] || data.filter((y) => y === x).length < data.filter((y) => y === modes[0]).length),
      params: { data, stat: 'mode', value: modes[0] },
    }
  }
  if (d === 2) {
    if (r.bool()) {
      const n = r.pick([6, 8])
      const data = Array.from({ length: n }, () => r.int(1, 30))
      const s = sorted(data)
      const value = (s[n / 2 - 1] + s[n / 2]) / 2
      need(s[n / 2 - 1] !== s[n / 2] && s.join() !== data.join())
      const unsortedMiddle = (data[n / 2 - 1] + data[n / 2]) / 2
      return {
        prompt: `Work out the median of these numbers: ${list(data)}`,
        ...exact(value),
        steps: [`Write the numbers in order: ${list(s)}`, `There are ${n} numbers, so the median is halfway between the ${n / 2}${n / 2 === 3 ? 'rd' : 'th'} and ${n / 2 + 1}th: ${s[n / 2 - 1]} and ${s[n / 2]}`, `(${s[n / 2 - 1]} + ${s[n / 2]}) ÷ 2 = ${fmt(value)}`],
        why: 'The median is the middle value of the ordered data. With an even number of values there are two middle values, so the median is halfway between them.',
        mistakes: [`Not putting the numbers in order first gives ${fmt(unsortedMiddle)}.`, `Choosing one of the two middle values, ${s[n / 2 - 1]} or ${s[n / 2]}, instead of the value halfway between them.`],
        wrong: [fmt(unsortedMiddle), fmt(s[n / 2 - 1]), fmt(s[n / 2]), fmt(sum(data) / n, 1), fmt(value + 1)],
        verify: () => data.filter((x) => x < value).length === data.filter((x) => x > value).length && data.filter((x) => x < value).length === n / 2,
        params: { data, stat: 'median', value },
      }
    }
    const n = r.pick([4, 5, 8, 10])
    const data = Array.from({ length: n }, () => r.int(10, 99) / 10)
    const total = Number(fmt(sum(data), 4))
    const value = Number(fmt(total / n, 6))
    need(Number(fmt(value, 2)) === value && !Number.isInteger(value))
    return {
      prompt: `Work out the mean of these numbers: ${list(data)}`,
      ...exact(value),
      steps: [`Add the numbers: ${data.map((x) => fmt(x)).join(' + ')} = ${fmt(total)}`, `Divide by how many there are: ${fmt(total)} ÷ ${n} = ${fmt(value)}`],
      why: 'The mean is the total of the values shared equally between them, whether or not the values are whole numbers.',
      mistakes: [`Giving the median, ${fmt(median(data))}, instead of the mean.`, `Dividing by ${n - 1} instead of ${n} gives ${fmt(total / (n - 1), 2)}.`],
      wrong: [fmt(median(data)), fmt(total / (n - 1), 2), fmt(total), fmt(value + 0.1), fmt(value * 10)],
      verify: () => close(value * n, data.reduce((a, b) => a + b, 0)),
      params: { data, stat: 'mean', value },
    }
  }
  const k = r.int(0, 2)
  if (k === 0) {
    const n = r.int(4, 6)
    const data = Array.from({ length: n }, () => r.int(2, 25))
    data[n - 1] += (n - (sum(data) % n)) % n
    const total = sum(data)
    const mean = total / n
    const hidden = data[n - 1]
    const known = data.slice(0, -1)
    return {
      prompt: `The mean of ${n} numbers is ${mean}. ${n - 1 === 3 ? 'Three' : n - 1 === 4 ? 'Four' : 'Five'} of the numbers are ${list(known)}. Work out the other number.`,
      ...exact(hidden),
      steps: [`Total of all ${n} numbers = mean × ${n} = ${mean} × ${n} = ${total}`, `Total of the known numbers = ${known.join(' + ')} = ${sum(known)}`, `Other number = ${total} − ${sum(known)} = ${hidden}`],
      why: 'The mean is the total divided by how many values there are, so the total must be the mean multiplied by the number of values.',
      mistakes: [`Giving the mean of the known numbers, ${fmt(sum(known) / (n - 1), 2)}.`, `Multiplying the mean by ${n - 1} instead of ${n} gives ${fmt(Math.abs(mean * (n - 1) - sum(known)))}.`],
      wrong: [fmt(sum(known) / (n - 1), 2), fmt(Math.abs(mean * (n - 1) - sum(known))), fmt(mean), fmt(hidden + n), fmt(total)],
      verify: () => (sum(known) + hidden) / n === mean,
      params: { known, n, mean, value: hidden, stat: 'missing' },
    }
  }
  if (k === 1) {
    const n = r.int(4, 8)
    const mean1 = r.int(5, 20)
    const mean2 = mean1 + r.pick([-2, -1, 1, 2, 3])
    const value = mean2 * (n + 1) - mean1 * n
    need(value > 0)
    return {
      prompt: `The mean of ${n} numbers is ${mean1}. One more number is added and the mean of the ${n + 1} numbers is ${mean2}. Work out the number that was added.`,
      ...exact(value),
      steps: [`Total of the ${n} numbers = ${mean1} × ${n} = ${mean1 * n}`, `Total of the ${n + 1} numbers = ${mean2} × ${n + 1} = ${mean2 * (n + 1)}`, `Number added = ${mean2 * (n + 1)} − ${mean1 * n} = ${value}`],
      why: 'Each mean gives a total. The difference between the two totals is the one number that was added.',
      mistakes: [`Assuming the new number equals the new mean, ${mean2}.`, `Assuming it equals the change in the mean, ${Math.abs(mean2 - mean1)}.`],
      wrong: [fmt(mean2), fmt(Math.abs(mean2 - mean1)), fmt(mean1 + mean2), fmt(mean2 * n - mean1 * n || 1), fmt(value + 1)],
      verify: () => (mean1 * n + value) / (n + 1) === mean2,
      params: { n, mean1, mean2, value, stat: 'added' },
    }
  }
  const nA = r.int(2, 9)
  const nB = r.int(2, 9)
  const mA = r.int(40, 80)
  const mB = r.int(40, 80)
  need(nA !== nB && mA !== mB)
  const value = Fr.of(nA * mA + nB * mB, nA + nB)
  const dec = Fr.toDecimal(value)
  need(dec !== null && dec.replace(/^\d+\.?/, '').length <= 2)
  return {
    prompt: `In a test, the mean mark of ${nA} students in group A is ${mA}. The mean mark of ${nB} students in group B is ${mB}. Work out the mean mark of all ${nA + nB} students.`,
    ...exact(Fr.toNumber(value)),
    steps: [`Total for group A = ${nA} × ${mA} = ${nA * mA}`, `Total for group B = ${nB} × ${mB} = ${nB * mB}`, `Overall total = ${nA * mA} + ${nB * mB} = ${nA * mA + nB * mB}`, `Mean = ${nA * mA + nB * mB} ÷ ${nA + nB} = ${fmt(Fr.toNumber(value))}`],
    why: 'The groups are different sizes, so the two means cannot simply be averaged. Each mean is turned back into a total first.',
    mistakes: [`Averaging the two means gives ${fmt((mA + mB) / 2)}.`, `Dividing the overall total by 2 instead of by ${nA + nB}.`],
    wrong: [fmt((mA + mB) / 2), fmt((nA * mA + nB * mB) / 2), fmt(mA + mB), fmt(Fr.toNumber(value) + 1), fmt(Fr.toNumber(Fr.of(nA * mB + nB * mA, nA + nB)), 2)],
    verify: () => {
      const marks = [...Array.from({ length: nA }, () => mA), ...Array.from({ length: nB }, () => mB)]
      return close(sum(marks) / marks.length, Fr.toNumber(value))
    },
    params: { nA, mA, nB, mB, value: Fr.toNumber(value), stat: 'combined' },
  }
}

/* ---------- mean from a frequency table ---------- */

const CONTEXTS = [
  { intro: 'The table shows the number of goals scored by a team in each of its matches.', x: 'Goals', item: 'goals', per: 'matches', mean: 'mean number of goals per match' },
  { intro: 'The table shows the number of pets owned by each student in a class.', x: 'Pets', item: 'pets', per: 'students', mean: 'mean number of pets per student' },
  { intro: 'The table shows the number of books read last month by each member of a club.', x: 'Books', item: 'books', per: 'members', mean: 'mean number of books per member' },
  { intro: 'The table shows the number of people in each car passing a school.', x: 'People', item: 'people', per: 'cars', mean: 'mean number of people per car' },
]

const expand = (xs: readonly number[], fsq: readonly number[]): number[] => xs.flatMap((x, i) => Array.from({ length: fsq[i] }, () => x))

const meanFrequencyTable: Gen = (r, d) => {
  const ctx = r.pick(CONTEXTS)
  const start = ctx.item === 'people' ? 1 : r.int(0, 1)
  const xs = [0, 1, 2, 3, 4].map((i) => i + start)
  const N = d === 3 ? r.pick([15, 21, 25, 31]) : r.pick([10, 20, 25, 50])
  // A random split of N into five frequencies, each at least 1.
  const cuts = sorted(r.shuffle(Array.from({ length: N - 1 }, (_, i) => i + 1)).slice(0, 4))
  const f = [cuts[0], cuts[1] - cuts[0], cuts[2] - cuts[1], cuts[3] - cuts[2], N - cuts[3]]
  const table = (freq: (number | string)[]): string => `${ctx.x}: ${xs.join(', ')}. Frequency: ${freq.join(', ')}.`
  const fx = xs.map((x, i) => x * f[i])
  const total = sum(fx)
  const data = expand(xs, f)
  if (d === 1) {
    if (r.bool()) {
      return {
        prompt: `${ctx.intro} ${table(f)} Work out the total number of ${ctx.item}.`,
        ...exact(total),
        steps: [`Multiply each value by its frequency: ${xs.map((x, i) => `${x} × ${f[i]} = ${fx[i]}`).join(', ')}`, `Add the results: ${fx.join(' + ')} = ${total}`],
        why: `Each row says how many ${ctx.per} had that number of ${ctx.item}, so value × frequency is the number of ${ctx.item} from that row.`,
        mistakes: [`Adding the frequencies gives ${N}, which is the number of ${ctx.per}.`, `Adding the values in the first row gives ${sum(xs)}.`],
        wrong: [fmt(N), fmt(sum(xs)), fmt(total + N), fmt(sum(xs) * 5), fmt(total - f[4])],
        verify: () => sum(data) === total && data.length === N,
        params: { xs, f, find: 'total', value: total },
      }
    }
    const best = Math.max(...f)
    need(f.filter((v) => v === best).length === 1)
    const mode = xs[f.indexOf(best)]
    return {
      prompt: `${ctx.intro} ${table(f)} Write down the modal number of ${ctx.item}.`,
      ...exact(mode),
      steps: [`The mode is the value with the highest frequency`, `The highest frequency is ${best}`, `It belongs to ${mode} ${ctx.item}, so the mode is ${mode}`],
      why: 'The mode is the most common value. In a frequency table that is the value with the largest frequency, not the largest frequency itself.',
      mistakes: [`Giving the highest frequency, ${best}, instead of the value it belongs to.`, `Giving the largest value in the table, ${xs[4]}.`],
      wrong: [fmt(best), fmt(xs[4]), fmt(xs[2] === mode ? xs[1] : xs[2]), fmt(N), fmt(xs[0] === mode ? xs[3] : xs[0])],
      verify: () => {
        const counts = xs.map((x) => data.filter((v) => v === x).length)
        return counts.every((c, i) => xs[i] === mode || c < counts[xs.indexOf(mode)])
      },
      params: { xs, f, find: 'mode', value: mode },
    }
  }
  if (d === 2) {
    const value = Fr.of(total, N)
    return {
      prompt: `${ctx.intro} ${table(f)} Work out the ${ctx.mean}.`,
      ...exact(Fr.toNumber(value)),
      steps: [`Multiply each value by its frequency and add: ${fx.join(' + ')} = ${total}`, `Add the frequencies: ${f.join(' + ')} = ${N}`, `Mean = ${total} ÷ ${N} = ${fmt(Fr.toNumber(value))}`],
      why: `The mean is the total number of ${ctx.item} divided by the number of ${ctx.per}. The total comes from value × frequency, and the number of ${ctx.per} is the sum of the frequencies.`,
      mistakes: [`Dividing by the number of rows, 5, gives ${fmt(total / 5, 2)}.`, `Dividing the sum of the frequencies by 5 gives ${fmt(N / 5, 2)}.`],
      wrong: [fmt(total / 5, 2), fmt(N / 5, 2), fmt(sum(xs) / 5, 2), fmt(total / sum(xs), 2), fmt(Fr.toNumber(value) + 0.5)],
      verify: () => close(sum(data) / data.length, Fr.toNumber(value)),
      params: { xs, f, find: 'mean', value: Fr.toNumber(value) },
    }
  }
  if (r.bool()) {
    const value = sorted(data)[(N - 1) / 2]
    let running = 0
    const cum = f.map((v) => (running += v))
    return {
      prompt: `${ctx.intro} ${table(f)} Work out the median number of ${ctx.item}.`,
      ...exact(value),
      steps: [`Total frequency = ${f.join(' + ')} = ${N}`, `The median is the (${N} + 1) ÷ 2 = ${(N + 1) / 2}th value`, `Running totals of the frequencies: ${cum.join(', ')}`, `The ${(N + 1) / 2}th value falls in the row for ${value}, so the median is ${value}`],
      why: 'The table lists the data in order already. Counting through the frequencies finds which row holds the middle value.',
      mistakes: [`Giving the middle value of the first row, ${xs[2]}, without using the frequencies.`, `Giving the position of the median, ${(N + 1) / 2}, instead of the value.`],
      wrong: [fmt(xs[2] === value ? xs[3] : xs[2]), fmt((N + 1) / 2), fmt(median(f)), fmt(value + 1 > xs[4] ? value - 1 : value + 1), fmt(N)],
      verify: () => data.filter((v) => v < value).length <= (N - 1) / 2 && data.filter((v) => v > value).length <= (N - 1) / 2,
      params: { xs, f, find: 'median', value },
    }
  }
  const hide = r.int(1, 3)
  const mean = Fr.of(total, N)
  const md = Fr.toDecimal(mean)
  need(md !== null && md.replace(/^\d+\.?/, '').length <= 2 && !Fr.eq(mean, Fr.of(xs[hide])))
  const shownF: (number | string)[] = f.map((v, i) => (i === hide ? 'x' : v))
  const knownFx = total - fx[hide]
  const knownN = N - f[hide]
  return {
    prompt: `${ctx.intro} ${table(shownF)} The ${ctx.mean} is ${md}. Work out the value of x.`,
    ...exact(f[hide], { pre: 'x = ' }),
    steps: [
      `Total number of ${ctx.item} = ${knownFx} + ${poly([[xs[hide], 'x']])}`,
      `Total frequency = ${knownN} + x`,
      `Mean: (${knownFx} + ${poly([[xs[hide], 'x']])}) ÷ (${knownN} + x) = ${md}, so ${knownFx} + ${poly([[xs[hide], 'x']])} = ${md}(${knownN} + x)`,
      `${knownFx} + ${poly([[xs[hide], 'x']])} = ${fmt(Fr.toNumber(mean) * knownN, 4)} + ${md}x`,
      `x = ${f[hide]}`,
    ],
    why: 'The mean is total ÷ total frequency, and both contain the unknown x. Writing that as an equation and multiplying up gives a linear equation in x.',
    mistakes: [`Leaving x out of the total frequency, so dividing by ${knownN} only.`, `Treating the mean as the missing frequency.`],
    wrong: [`x = ${f[hide] + 1}`, `x = ${f[hide] + 2}`, `x = ${Math.max(1, f[hide] - 1) === f[hide] ? f[hide] + 3 : Math.max(1, f[hide] - 1)}`, `x = ${knownN}`, `x = ${fmt(Math.round(Fr.toNumber(mean) * 5))}`],
    verify: () => {
      const works: number[] = []
      for (let x = 0; x <= 200; x++) if ((knownFx + xs[hide] * x) * mean.d === mean.n * (knownN + x)) works.push(x)
      return works.length === 1 && works[0] === f[hide]
    },
    params: { xs, f, find: 'missing-frequency', hide, value: f[hide] },
  }
}

/* ---------- estimated mean from grouped data (Higher) ---------- */

const GROUPED = [
  { intro: 'The table shows the times, t minutes, that some students took to complete a puzzle.', v: 't', unit: 'minutes', head: 'Time (t minutes)', total: 'total time taken by all the students', mean: 'mean time' },
  { intro: 'The table shows the masses, m grams, of some apples.', v: 'm', unit: 'g', head: 'Mass (m grams)', total: 'total mass of all the apples', mean: 'mean mass' },
  { intro: 'The table shows the heights, h cm, of some plants.', v: 'h', unit: 'cm', head: 'Height (h cm)', total: 'total height of all the plants', mean: 'mean height' },
  { intro: 'The table shows the distances, d km, that some workers travel to work.', v: 'd', unit: 'km', head: 'Distance (d km)', total: 'total distance travelled by all the workers', mean: 'mean distance' },
]

const groupedMean: Gen = (r, d) => {
  const ctx = r.pick(GROUPED)
  const classes = d === 1 ? 4 : 5
  const unequal = d === 3 && r.bool()
  const width = r.pick([5, 10, 20])
  const start = r.int(0, 4) * width
  const widths = unequal ? r.pick([[1, 1, 2, 2, 4], [2, 1, 1, 2, 4], [1, 1, 1, 2, 3], [2, 2, 1, 1, 4]]).map((k) => k * width) : Array.from({ length: classes }, () => width)
  const edges = [start]
  for (const w of widths) edges.push(edges[edges.length - 1] + w)
  const f = Array.from({ length: classes }, () => r.int(2, 18))
  const N = sum(f)
  const mids = widths.map((_, i) => (edges[i] + edges[i + 1]) / 2)
  const cls = (i: number): string => `${edges[i]} < ${ctx.v} ≤ ${edges[i + 1]}`
  const table = `${ctx.head} and frequency: ${f.map((v, i) => `${cls(i)}, ${v}`).join('; ')}.`
  const fm = mids.map((m, i) => m * f[i])
  const total = sum(fm)
  const o: NumOpts = { unit: ctx.unit }
  if (d === 1) {
    return {
      prompt: `${ctx.intro} ${table} Work out an estimate for the ${ctx.total}.`,
      ...exact(total, o),
      steps: [`Use the midpoint of each class: ${list(mids)}`, `Multiply each midpoint by its frequency: ${mids.map((m, i) => `${fmt(m)} × ${f[i]} = ${fmt(fm[i])}`).join(', ')}`, `Add the results: ${fm.map((v) => fmt(v)).join(' + ')} = ${fmt(total)}`],
      why: 'The exact values are not known, only the class each one is in. The midpoint is the best single estimate for every value in a class.',
      mistakes: [`Using the upper end of each class instead of the midpoint gives ${fmt(sum(f.map((v, i) => v * edges[i + 1])))}.`, `Adding the frequencies gives ${N}, the number of items, not the total.`],
      wrong: [sum(f.map((v, i) => v * edges[i + 1])), sum(f.map((v, i) => v * edges[i])), N, sum(mids), total + N].map((x) => show(x, o)),
      verify: () => close(sum(f.flatMap((v, i) => Array.from({ length: v }, () => (edges[i] + edges[i + 1]) / 2))), total),
      params: { edges, f, find: 'total', value: total },
    }
  }
  if (d === 2 || unequal) {
    const value = total / N
    return {
      prompt: `${ctx.intro} ${table} Work out an estimate for the ${ctx.mean}. Give your answer correct to 1 decimal place.`,
      ...approx(value, 1, o),
      steps: [`Midpoints of the classes: ${list(mids)}`, `Midpoint × frequency, added up: ${fm.map((v) => fmt(v)).join(' + ')} = ${fmt(total)}`, `Total frequency = ${f.join(' + ')} = ${N}`, `Estimated mean = ${fmt(total)} ÷ ${N} = ${showApprox(value, 1, o)}`],
      why: `Each value is estimated by the midpoint of its class${unequal ? ' (the classes here have different widths, so each midpoint must be worked out separately)' : ''}. The estimated total divided by the number of values gives the estimated mean.`,
      mistakes: [`Dividing by the number of classes, ${classes}, gives ${showApprox(total / classes, 1, o)}.`, `Using the upper end of each class instead of the midpoint gives ${showApprox(sum(f.map((v, i) => v * edges[i + 1])) / N, 1, o)}.`],
      wrong: [total / classes, sum(f.map((v, i) => v * edges[i + 1])) / N, sum(f.map((v, i) => v * edges[i])) / N, sum(mids) / classes, value + width / 2].map((x) => showApprox(x, 1, o)),
      verify: () => {
        const estimates = f.flatMap((v, i) => Array.from({ length: v }, () => edges[i] + (edges[i + 1] - edges[i]) / 2))
        return close(sum(estimates) / estimates.length, value) && value > edges[0] && value < edges[classes]
      },
      params: { edges, f, find: 'mean', value },
    }
  }
  const idx = f.flatMap((v, i) => Array.from({ length: v }, () => i))
  const lowMid = idx[Math.floor((N - 1) / 2)]
  const highMid = idx[Math.ceil((N - 1) / 2)]
  const half = idx[Math.max(0, Math.ceil(N / 2) - 1)]
  need(lowMid === highMid && half === lowMid)
  let running = 0
  const cum = f.map((v) => (running += v))
  const modal = f.indexOf(Math.max(...f))
  const display = cls(lowMid)
  const others = [0, 1, 2, 3, 4].filter((i) => i !== lowMid)
  const ordered = [...others.filter((i) => i === modal || i === 2), ...others.filter((i) => i !== modal && i !== 2)]
  return {
    prompt: `${ctx.intro} ${table} Find the class interval that contains the median.`,
    ...text(display, [`${edges[lowMid]}-${edges[lowMid + 1]}`, `${edges[lowMid]} to ${edges[lowMid + 1]}`, `${edges[lowMid]}<${ctx.v}<=${edges[lowMid + 1]}`, `${edges[lowMid]}<x≤${edges[lowMid + 1]}`]),
    steps: [`Total frequency = ${f.join(' + ')} = ${N}`, `The median is about the ${fmt(N / 2)}th value`, `Running totals of the frequencies: ${cum.join(', ')}`, `The running total first reaches ${fmt(N / 2)} in the class ${display}`],
    why: 'The classes are in order, so adding the frequencies one class at a time shows which class the middle value falls in.',
    mistakes: [`Choosing the middle class in the table, ${cls(2)}, without using the frequencies.`, `Choosing the class with the highest frequency, ${cls(modal)}, which is the modal class.`],
    wrong: ordered.map(cls),
    verify: () => {
      const below = sum(f.slice(0, lowMid))
      const upTo = below + f[lowMid]
      return below < N / 2 && upTo >= (N + 1) / 2 && below < (N + 1) / 2
    },
    params: { edges, f, find: 'median-class', value: lowMid },
  }
}

export const PROBABILITY_TOPICS: TopicDef[] = [
  { id: 'single-event-probability', name: 'Probability of a single event', area: 'probability', tier: 'both', summary: 'Find the probability of one event from equally likely outcomes.', gen: singleEvent },
  { id: 'relative-frequency', name: 'Relative frequency and expected outcomes', area: 'probability', tier: 'both', summary: 'Estimate probabilities from experiments and work out expected numbers of outcomes.', gen: relativeFrequency },
  { id: 'combined-events', name: 'Independent and combined events', area: 'probability', tier: 'both', summary: 'Find the probability of two independent events, as on a tree diagram.', gen: combinedEvents },
  { id: 'conditional-probability', name: 'Conditional probability', area: 'probability', tier: 'higher', summary: 'Find probabilities for two picks without replacement.', gen: conditionalProbability },
]

export const STATISTICS_TOPICS: TopicDef[] = [
  { id: 'averages-range', name: 'Mean, median, mode and range', area: 'statistics', tier: 'both', summary: 'Find the mean, median, mode and range of a list and use the mean to find missing values.', gen: averagesRange },
  { id: 'mean-frequency-table', name: 'Averages from a frequency table', area: 'statistics', tier: 'both', summary: 'Find the mean, mode and median from a frequency table.', gen: meanFrequencyTable },
  { id: 'grouped-mean', name: 'Estimated mean from grouped data', area: 'statistics', tier: 'higher', summary: 'Estimate the mean and find the median class from a grouped frequency table.', gen: groupedMean },
]
