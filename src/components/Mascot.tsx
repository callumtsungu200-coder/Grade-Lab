import { useId } from 'react'
import { useReducedMotion } from 'motion/react'

/**
 * Orbi, Grade Lab's planet: the one in the logo, with its ring and a moon
 * that goes round it. Built the way the other models are: flat colour, one
 * light from the top left, a lit edge and a shaded edge. No face and no
 * sparkle; the motion gives it its character. It bobs (".msc" in brand.css),
 * the moon orbits, and both hold still for people who ask for less motion.
 */

// The planet is the orange of the brand gradient. The ring and the moon take
// their colours from brand.css, so they stay visible in light and dark.
const BODY = '#e28157'
const BODY_LIGHT = '#f0b095'
const BODY_DARK = '#c9532f'
const BELT = '#d66b42'
const RING = 'var(--orbi-ring)'
const RING_FAR = 'var(--orbi-ring-far)'
const MOON = 'var(--orbi-moon)'
const MOON_LIGHT = 'var(--orbi-moon-lit)'
const MOON_DARK = 'var(--orbi-moon-shade)'

const r1 = (n: number) => Math.round(n * 10) / 10

/** The lit and shaded edges of a ball: a crescent hugging the outline between two angles. */
function crescent(cx: number, cy: number, r: number, from: number, to: number, inner: number): string {
  const at = (deg: number) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)]
  const [ax, ay] = at(from)
  const [bx, by] = at(to)
  return `M${r1(ax)},${r1(ay)} A${r},${r} 0 0 1 ${r1(bx)},${r1(by)} A${r1(r * inner)},${r1(r * inner)} 0 0 0 ${r1(ax)},${r1(ay)} Z`
}

// The planet, and the ring tilted round it.
const CX = 80
const CY = 78
const R = 40
const RX = 64
const RY = 17
const TILT = -16
const cosT = Math.cos((TILT * Math.PI) / 180)
const sinT = Math.sin((TILT * Math.PI) / 180)
const onRing = (deg: number): [number, number] => {
  const x = RX * Math.cos((deg * Math.PI) / 180)
  const y = RY * Math.sin((deg * Math.PI) / 180)
  return [r1(CX + x * cosT - y * sinT), r1(CY + x * sinT + y * cosT)]
}
const [EX, EY] = onRing(0)
const [WX, WY] = onRing(180)
const NEAR = `M${EX},${EY} A${RX},${RY} ${TILT} 0 1 ${WX},${WY}`
const FAR = `M${WX},${WY} A${RX},${RY} ${TILT} 0 1 ${EX},${EY}`
const ORBIT = `${NEAR} A${RX},${RY} ${TILT} 0 1 ${EX},${EY}`
const [RESTX, RESTY] = onRing(138)

function Moon() {
  return (
    <>
      <circle r="6.5" style={{ fill: MOON }} />
      <path d={crescent(0, 0, 6.5, -38, 128, 1.5)} style={{ fill: MOON_DARK }} />
      <path d={crescent(0, 0, 6.5, 168, 262, 1.7)} style={{ fill: MOON_LIGHT }} />
    </>
  )
}

export default function Mascot({ size = 150, className = '' }: { size?: number; className?: string }) {
  const clip = 'msc' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const still = useReducedMotion()
  // The moon is drawn twice, behind the planet and in front of it; each copy
  // shows for the half of the orbit it belongs to.
  const orbiting = (near: boolean) => (
    <g opacity={near ? 1 : 0}>
      <animateMotion dur="16s" repeatCount="indefinite" path={ORBIT} />
      <animate attributeName="opacity" values={near ? '1;0' : '0;1'} keyTimes="0;0.5" calcMode="discrete" dur="16s" repeatCount="indefinite" />
      <Moon />
    </g>
  )

  return (
    <svg className={'msc' + (className ? ' ' + className : '')} width={size} height={size} viewBox="0 0 160 160" aria-hidden="true">
      <defs>
        <clipPath id={clip}>
          <circle cx={CX} cy={CY} r={R} />
        </clipPath>
      </defs>

      <ellipse className="msc-shadow" cx="80" cy="150" rx="30" ry="4" />

      <g className="msc-body">
        <path d={FAR} fill="none" style={{ stroke: RING_FAR }} strokeWidth="8" />
        {!still && orbiting(false)}

        <circle cx={CX} cy={CY} r={R} fill={BODY} />
        <g clipPath={`url(#${clip})`} fill="none" stroke={BELT} strokeLinecap="round">
          <path d={`M30,${CY - 12} A${RX},${RY} ${TILT} 0 0 132,${CY - 40}`} strokeWidth="7" />
          <path d={`M34,${CY + 24} A${RX},${RY} ${TILT} 0 0 130,${CY - 2}`} strokeWidth="5" />
        </g>
        <path d={crescent(CX, CY, R, -38, 128, 1.5)} fill={BODY_DARK} />
        <path d={crescent(CX, CY, R, 168, 262, 1.7)} fill={BODY_LIGHT} />

        <path d={NEAR} fill="none" style={{ stroke: RING }} strokeWidth="8" />
        {still ? (
          <g transform={`translate(${RESTX} ${RESTY})`}>
            <Moon />
          </g>
        ) : (
          orbiting(true)
        )}
      </g>
    </svg>
  )
}
