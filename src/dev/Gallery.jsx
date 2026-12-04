/* Development only. Shows screens that normally need an account, a paid
   trial or a particular moment, so their design can be checked without
   signing in. Open the dev server with ?gallery=<name>, for example
   http://localhost:5173/?gallery=paywall

   Never loaded in a production build (see main.jsx). Nothing here talks
   to Supabase or Stripe; every prop is a harmless stub. */
import AuthGate from '../components/AuthGate.jsx'
import Gate from '../components/Gate.jsx'
import Paywall from '../components/Paywall.jsx'
import UnlockSetModal from '../components/UnlockSetModal.jsx'
import DeckComplete from '../components/DeckComplete.jsx'
import AdminDashboard from '../components/AdminDashboard.jsx'
import Empty from '../components/Empty'
import Mascot from '../components/Mascot'
import Logo from '../components/Logo.jsx'
import { SUBJECT_ORDER } from '../subjects.js'
import { OWNER_EMAILS } from '../supabaseConfig.js'
import Model, { MODEL_NAMES, SubjectModel } from '../models'
import Dither from '../ui/Dither'

const noop = () => {}

const OBJECTS = ['cards', 'quiz', 'exam', 'due', 'flame', 'gem', 'trophy', 'badge', 'badge-locked', 'lock', 'books']

/* Every model: large on the page, then at the sizes the app uses on a sheet and on ink. */
function ModelSheet() {
  const small = [44, 28, 20]
  return (
    <div style={{ padding: 16, display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fill, minmax(236px, 1fr))' }}>
      <div style={{ border: '1px solid var(--line)', borderRadius: 12, overflow: 'hidden', background: 'var(--bg)' }}>
        <div style={{ padding: '6px 10px 0', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--dim)' }}>orbi</div>
        <div style={{ display: 'grid', placeItems: 'center', padding: '4px 0 10px' }}>
          <Mascot size={132} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
          {['var(--bg-1)', '#17191c'].map((bg) => (
            <div key={bg} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '8px 6px', background: bg }}>
              <Mascot size={64} />
              <Mascot size={36} />
            </div>
          ))}
        </div>
      </div>
      {MODEL_NAMES.map((name) => (
        <div key={name} style={{ border: '1px solid var(--line)', borderRadius: 12, overflow: 'hidden', background: 'var(--bg)' }}>
          <div style={{ padding: '6px 10px 0', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--dim)' }}>{name}</div>
          <div style={{ display: 'grid', placeItems: 'center', padding: '4px 0 10px' }}>
            <Model name={name} size={132} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
            {['var(--bg-1)', '#17191c'].map((bg) => (
              <div key={bg} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '8px 6px', background: bg }}>
                {small.map((s) => (
                  <Model key={s} name={name} size={s} />
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

/* The app icons are pictures of the logo. This draws them in the browser from
   public/brand/gradelab-icon.svg and downloads the five PNGs that live in
   public/icons, so no image library is needed. Move the downloads there. */
const ICONS = [
  ['icon-180.png', 180, 1, true],
  ['icon-192.png', 192, 1, true],
  ['icon-512.png', 512, 1, true],
  ['icon-maskable-512.png', 512, 0.8, true], // the art at 80%, so a round mask never clips it
  ['favicon-32.png', 32, 1, false], // keeps its rounded corners
]

// An SVG drawn as an image can't fetch anything, so the @import of Nunito in
// the icon file is replaced by the font itself, written into the SVG.
async function nunitoFace() {
  const css = await (await fetch('https://fonts.googleapis.com/css2?family=Nunito:wght@900&display=block')).text()
  const faces = css.split('@font-face').slice(1)
  const latin = faces.find((f) => f.includes('U+0000-00FF')) || faces[faces.length - 1] || ''
  const src = latin.match(/url\((https:[^)]+)\)/)
  if (!src) throw new Error('Could not find Nunito Black on Google Fonts')
  const font = await (await fetch(src[1])).blob()
  const data = await new Promise((ok, fail) => {
    const reader = new FileReader()
    reader.onload = () => ok(reader.result)
    reader.onerror = fail
    reader.readAsDataURL(font)
  })
  return `@font-face { font-family: 'Nunito'; font-weight: 900; src: url(${data}) format('woff2'); }`
}

async function downloadIcons() {
  const svg = (await (await fetch('/brand/gradelab-icon.svg')).text()).replace(/@import url\([^)]*\);?/, await nunitoFace())
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  const img = new Image()
  await new Promise((ok, fail) => {
    img.onload = ok
    img.onerror = fail
    img.src = url
  })
  for (const [name, size, inner, fill] of ICONS) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const g = canvas.getContext('2d')
    if (fill) {
      g.fillStyle = '#ffffff'
      g.fillRect(0, 0, size, size)
    }
    const d = size * inner
    g.drawImage(img, (size - d) / 2, (size - d) / 2, d, d)
    const a = document.createElement('a')
    a.href = canvas.toDataURL('image/png')
    a.download = name
    a.click()
  }
  URL.revokeObjectURL(url)
}

const SCREENS = {
  models: () => <ModelSheet />,
  login: () => <AuthGate onDemo={noop} onBack={noop} />,
  signup: () => <AuthGate onDemo={noop} onBack={noop} startMode="signup" />,
  recovery: () => <AuthGate recovery onRecovered={noop} />,
  gate: () => <Gate onUnlock={noop} onDemo={noop} />,
  paywall: () => <Paywall email="student@example.com" trialDaysLeft={0} onClose={noop} onRefresh={noop} onSignOut={noop} refreshing={false} />,
  'paywall-trial': () => <Paywall email="student@example.com" trialDaysLeft={4} onClose={noop} onRefresh={noop} onSignOut={noop} refreshing={false} />,
  unlock: () => <UnlockSetModal request={{ label: '1.2 Cell division', kind: 'cards' }} signedIn onUpgrade={noop} onClose={noop} />,
  'unlock-guest': () => <UnlockSetModal request={{ label: '1.2 Cell division', kind: 'cards' }} signedIn={false} guest onUpgrade={noop} onClose={noop} />,
  'deck-complete': () => <DeckComplete count={24} onClose={noop} />,
  // The owner's view. It loads accounts from Supabase, so without the owner's
  // login it shows the page with no rows.
  admin: () => <AdminDashboard user={{ id: 'dev', email: OWNER_EMAILS[0] }} onExit={noop} />,
  brand: () => (
    <div className="main" style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      <div style={{ display: 'flex', gap: 32, alignItems: 'center', flexWrap: 'wrap' }}>
        <Logo />
        <img src="/icons/icon-192.png" width="96" height="96" alt="App icon" style={{ borderRadius: 22 }} />
        <img src="/icons/favicon-32.png" width="32" height="32" alt="Favicon" />
        <Mascot size={120} />
      </div>
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
        <div className="tile brandfill" style={{ minHeight: 220 }}>
          <Dither />
          <p className="eyebrow" style={{ color: 'inherit', opacity: 0.8 }}>.brandfill</p>
          <h2 className="tile-title">The brand fill</h2>
        </div>
        <div className="tile brandfill" style={{ minHeight: 220 }}>
          <Dither angle={90} />
          <p className="eyebrow" style={{ color: 'inherit', opacity: 0.8 }}>angle 90</p>
          <h2 className="tile-title">Left to right</h2>
        </div>
        <div className="tile" style={{ gap: 12, alignItems: 'flex-start' }}>
          <h2 className="tile-title">App icons</h2>
          <p className="tile-sub" style={{ margin: 0 }}>
            Drawn here from public/brand/gradelab-icon.svg. Move the five downloads into public/icons.
          </p>
          <button type="button" className="btn primary" onClick={downloadIcons}>
            Download app icons
          </button>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        {SUBJECT_ORDER.map((id) => (
          <span key={id} className="subject-chip lg" data-subj={id} title={id}>
            <SubjectModel subject={id} size={34} />
          </span>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        {OBJECTS.map((name) => (
          <Model key={name} name={name} size={44} />
        ))}
      </div>
      <div className="panel">
        <Empty title="An empty state" action={<button className="btn">An action</button>}>
          One or two sentences on what will appear here and why.
        </Empty>
      </div>
    </div>
  ),
}

export default function Gallery({ name }) {
  const Screen = SCREENS[name]
  if (!Screen) {
    return (
      <div className="main">
        <h1 className="page-title">Gallery</h1>
        <p className="page-sub">Development previews of screens that are hard to reach.</p>
        <ul>
          {Object.keys(SCREENS).map((k) => (
            <li key={k}>
              <a href={`?gallery=${k}`}>{k}</a>
            </li>
          ))}
        </ul>
      </div>
    )
  }
  return <Screen />
}
