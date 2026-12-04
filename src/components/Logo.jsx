// Grade Lab logo, drawn as SVG so it stays sharp at any size and follows
// the light and dark themes: the stacked wordmark inside an orbit with a
// small planet (revision that keeps coming back round). The orbit carries
// the brand gradient (persimmon haze), with its stops set in brand.css.
// The wordmark is set in Nunito Black, which index.html loads.
//
//   <Logo />    size it with CSS, by giving .brandlogo-full a width
//
// `live` makes the planet bob (use while something loads). The app icons in
// public/icons are pictures of the same logo (public/brand/gradelab-icon.svg).
import { useId } from "react"

const FONT = "Nunito, 'Segoe UI', Arial, sans-serif"

export default function Logo({ className = "", live = false, title = "Grade Lab" }) {
  const p = "lg" + useId().replace(/[^a-zA-Z0-9]/g, "")
  const word = { fontFamily: FONT, fontWeight: 900, fontSize: 98, letterSpacing: "-3px" }
  return (
    <span className={"brandlogo" + (live ? " live" : "") + (className ? " " + className : "")}>
      <svg className="brandlogo-full" viewBox="0 0 460 290" role="img" aria-label={title}>
        <defs>
          <linearGradient id={p + "o"} x1="15" y1="250" x2="445" y2="50" gradientUnits="userSpaceOnUse">
            <stop offset="0" style={{ stopColor: "var(--logo-a)" }} />
            <stop offset="0.5" style={{ stopColor: "var(--logo-b)" }} />
            <stop offset="1" style={{ stopColor: "var(--logo-c)" }} />
          </linearGradient>
          {/* The orbit is a ring (the outer ellipse less an inner one) that
              breaks around the letters where it passes behind them. */}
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
    </span>
  )
}
