import { useMemo } from 'react'

// The logo's colours, the yellow of Orbi's spark and the green of "known".
const COLOURS = ['#c4ccd3', '#d3bfb8', '#e0a690', '#e28157', '#d55530']

/**
 * A short fall of confetti across the whole screen, for the moments that
 * earn it: a finished deck, a perfect quiz. Decorative only, and hidden for
 * people who ask their device to reduce motion (see primitives.css).
 */
export default function Confetti({ count = 36 }: { count?: number }) {
  // Built once, so the pieces don't jump about when the parent re-renders.
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 0.5,
        duration: 2.2 + Math.random() * 1.6,
        size: 6 + Math.random() * 6,
        colour: COLOURS[i % COLOURS.length],
        round: i % 3 === 0,
      })),
    [count],
  )

  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.id}
          className={'confetti-piece' + (p.round ? ' round' : '')}
          style={{
            left: p.left + '%',
            width: p.size,
            height: p.size,
            background: p.colour,
            animationDelay: p.delay + 's',
            animationDuration: p.duration + 's',
          }}
        />
      ))}
    </div>
  )
}
