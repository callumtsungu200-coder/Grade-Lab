// Grade Lab logo, drawn as SVG so it stays sharp at any size and follows
// the light and dark themes. The mark is a wordmark inside an orbit with a
// small planet: revision that keeps coming back round. The mark is a
// persimmon square; the orbit carries the brand gradient (persimmon haze),
// with its stops set in brand.css.
//
//   <Logo />            compact: the "G" icon beside "Grade Lab" on one line
//   <Logo stacked />    the full logo: stacked wordmark inside its orbit
//   <LogoMark />        the square "G" icon on its own
//
// `live` makes the planet bob (use while something loads). The wordmark is
// set in Nunito Black; the icon's "G" is a drawn shape, so it looks the same
// everywhere.
import { useId } from "react"

const FONT = "Nunito, 'Segoe UI', Arial, sans-serif"

// The "G" of the icon, drawn as one stroke (an open ring and its bar) so
// the icon never depends on a font being loaded.
const G = "M62.9 35.6 A20 20 0 1 0 68 49 H51"

// The orbit's gradient. Its three stops come from --logo-a/b/c, so the mark
// (always on its persimmon square) and the full logo (on the page) can differ.
function Defs({ p, x1, y1, x2, y2 }) {
  return (
    <linearGradient id={p + "o"} x1={x1} y1={y1} x2={x2} y2={y2} gradientUnits="userSpaceOnUse">
      <stop offset="0" style={{ stopColor: "var(--logo-a)" }} />
      <stop offset="0.5" style={{ stopColor: "var(--logo-b)" }} />
      <stop offset="1" style={{ stopColor: "var(--logo-c)" }} />
    </linearGradient>
  )
}

export function LogoMark({ size = 0, glow = false, live = false, className = "", title = "" }) {
  const p = "lgm" + useId().replace(/[^a-zA-Z0-9]/g, "")
  const cls = "brandlogo-mark" + (glow ? " glow" : "") + (live ? " live" : "") + (className ? " " + className : "")
  const style = size ? { width: size, height: size } : undefined
  return (
    <svg className={cls} style={style} viewBox="0 0 96 96" role={title ? "img" : undefined} aria-label={title || undefined} aria-hidden={title ? undefined : true}>
      <defs>
        <Defs p={p} x1="4" y1="80" x2="92" y2="16" />
        <mask id={p + "m"} maskUnits="userSpaceOnUse" x="-10" y="-10" width="116" height="116">
          <rect x="-10" y="-10" width="116" height="116" fill="#fff" />
          <ellipse cx="49.5" cy="46" rx="43" ry="20.5" fill="#000" />
          <path transform="rotate(24 48 48)" d={G} fill="none" stroke="#000" strokeWidth="19" strokeLinecap="round" strokeLinejoin="round" />
        </mask>
      </defs>
      <rect width="96" height="96" rx="22" fill="#d55530" />
      <g transform="rotate(-24 48 48)">
        <ellipse cx="48" cy="48" rx="44" ry="25" fill={`url(#${p}o)`} mask={`url(#${p}m)`} />
        <circle className="lg-planet" cx="86" cy="38" r="6.5" style={{ fill: "var(--logo-c)" }} />
      </g>
      <path d={G} fill="none" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function LogoFull({ glow = false, live = false, className = "", title = "Grade Lab" }) {
  const p = "lgf" + useId().replace(/[^a-zA-Z0-9]/g, "")
  const cls = "brandlogo-full" + (glow ? " glow" : "") + (live ? " live" : "") + (className ? " " + className : "")
  const word = { fontFamily: FONT, fontWeight: 900, fontSize: 98, letterSpacing: "-3px" }
  return (
    <svg className={cls} viewBox="0 0 460 290" role="img" aria-label={title}>
      <defs>
        <Defs p={p} x1="15" y1="250" x2="445" y2="50" />
        <mask id={p + "m"} maskUnits="userSpaceOnUse" x="-60" y="-80" width="580" height="450">
          <rect x="-60" y="-80" width="580" height="450" fill="#fff" />
          <ellipse cx="236" cy="135" rx="213" ry="95" fill="#000" />
          <g transform="rotate(14 230 145)" fill="#000" stroke="#000" strokeWidth="13" strokeLinejoin="round" style={word}>
            <text x="100" y="140">Grade</text>
            <text x="148" y="224">Lab</text>
          </g>
        </mask>
      </defs>
      <g transform="rotate(-14 230 145)">
        <ellipse cx="230" cy="145" rx="215" ry="108" fill={`url(#${p}o)`} mask={`url(#${p}m)`} />
        <circle className="lg-planet" cx="419" cy="95" r="16" style={{ fill: "var(--logo-c)" }} />
      </g>
      <g fill="currentColor" style={word} aria-hidden="true">
        <text x="100" y="140">Grade</text>
        <text x="148" y="224">Lab</text>
      </g>
    </svg>
  )
}

export default function Logo({ className = "", glow = false, live = false, stacked = false }) {
  if (stacked) {
    return (
      <span className={"brandlogo full " + className}>
        <LogoFull glow={glow} live={live} />
      </span>
    )
  }
  return (
    <span className={"brandlogo " + className}>
      <LogoMark glow={glow} live={live} />
      <span className="brandlogo-word">Grade<span>&nbsp;Lab</span></span>
    </span>
  )
}
