import { useLayoutEffect, useRef } from 'react'

/* The brand gradient, drawn as an ordered dither.

   Every cell is one flat colour: the picture only ever holds the gradient's
   five stops, and an 8×8 Bayer matrix decides, cell by cell, which of the two
   nearest stops shows. The canvas keeps one pixel per cell and CSS scales it
   up without smoothing, so it costs almost nothing and stays sharp on any
   screen. Put it first inside a .brandfill element (primitives.css): it sizes
   itself to that element, and the element's own smooth gradient shows until
   it has drawn, or if it never can. */

/** The 8×8 Bayer threshold matrix, row by row. */
const BAYER = [
  0, 32, 8, 40, 2, 34, 10, 42,
  48, 16, 56, 24, 50, 18, 58, 26,
  12, 44, 4, 36, 14, 46, 6, 38,
  60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41,
  51, 19, 59, 27, 49, 17, 57, 25,
  15, 47, 7, 39, 13, 45, 5, 37,
  63, 31, 55, 23, 61, 29, 53, 21,
]

/** Where each stop sits along the gradient. Keep in step with .brandfill. */
const AT = [0, 0.38, 0.64, 0.84, 1]
const TOKENS = ['--g1', '--g2', '--g3', '--g4', '--g5']
/** The stops as tokens.css has them, for when a token cannot be read. */
const FALLBACK = ['#c4ccd3', '#d3bfb8', '#e0a690', '#e28157', '#d55530']

type RGB = [number, number, number]

function parseHex(value: string): RGB | null {
  const hex = value.trim().replace(/^#/, '')
  const full = hex.length === 3 ? hex.replace(/./g, (c) => c + c) : hex
  if (!/^[0-9a-f]{6}$/i.test(full)) return null
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)]
}

function readStops(el: Element): RGB[] {
  const css = getComputedStyle(el)
  return TOKENS.map((name, i) => parseHex(css.getPropertyValue(name)) ?? (parseHex(FALLBACK[i]) as RGB))
}

export interface DitherProps {
  /** Direction, as in a CSS gradient: 180 runs top to bottom, 90 left to right. */
  angle?: number
  /** Cell size in CSS pixels. */
  cell?: number
  className?: string
}

export default function Dither({ angle = 180, cell = 5, className = '' }: DitherProps) {
  const ref = useRef<HTMLCanvasElement>(null)

  useLayoutEffect(() => {
    const canvas = ref.current
    const host = canvas?.parentElement
    if (!canvas || !host) return
    let last = ''

    const draw = () => {
      const width = host.clientWidth
      const height = host.clientHeight
      if (!width || !height) return
      // A cell is a whole number of device pixels, so every one is the same size.
      const dpr = Math.max(1, window.devicePixelRatio || 1)
      const px = Math.max(1, Math.round(cell * dpr))
      const cols = Math.ceil((width * dpr) / px) + 1
      const rows = Math.ceil((height * dpr) / px) + 1
      const key = `${cols}x${rows}@${px}/${dpr}`
      if (key === last) return
      const ctx = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null
      if (!ctx) return
      last = key

      canvas.width = cols
      canvas.height = rows
      canvas.style.width = `${(cols * px) / dpr}px`
      canvas.style.height = `${(rows * px) / dpr}px`

      const stops = readStops(canvas)
      const rad = (angle * Math.PI) / 180
      const dx = Math.sin(rad)
      const dy = -Math.cos(rad)
      const span = Math.abs(cols * dx) + Math.abs(rows * dy) || 1
      const image = ctx.createImageData(cols, rows)
      const data = image.data
      let o = 0
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          // How far along the gradient this cell is, 0 to 1.
          const t = Math.min(1, Math.max(0, ((x + 0.5 - cols / 2) * dx + (y + 0.5 - rows / 2) * dy) / span + 0.5))
          let i = 0
          while (i < AT.length - 2 && t > AT[i + 1]) i++
          const mixAt = (t - AT[i]) / (AT[i + 1] - AT[i])
          const threshold = (BAYER[(y & 7) * 8 + (x & 7)] + 0.5) / 64
          const c = mixAt > threshold ? stops[i + 1] : stops[i]
          data[o++] = c[0]
          data[o++] = c[1]
          data[o++] = c[2]
          data[o++] = 255
        }
      }
      ctx.putImageData(image, 0, 0)
    }

    draw()
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(draw)
    observer?.observe(host)
    // Zooming changes the device pixel ratio without always resizing the host.
    window.addEventListener('resize', draw)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', draw)
    }
  }, [angle, cell])

  return <canvas ref={ref} className={'dither' + (className ? ' ' + className : '')} aria-hidden="true" />
}
