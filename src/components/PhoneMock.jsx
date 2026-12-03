import { Meter, Track } from "../ui/progress"
import Model, { SubjectModel } from "../models"
import Mascot from "./Mascot"
import { IconCheck } from "./icons"

/* Small-scale copies of three Grade Lab screens, shown inside a phone frame
   on the landing page. They are built from the app's own parts (the same
   meters, tracks, subject icons and Orbi), so they change when the app does.
   The content is sample content; the whole thing is decorative. */

function CardsScreen() {
  return (
    <div className="pm-screen" data-subj="biology">
      <div className="pm-bar">
        <span className="subject-chip pm-chip"><SubjectModel subject="biology" size={24} /></span>
        <b>Cell structure</b>
        <span className="tag">AQA</span>
      </div>
      <Track marks={["known", "known", "learning", "known", null, null, null, null]} current={4} label="" />
      <div className="pm-card">
        <span className="eyebrow">Question</span>
        <p className="pm-q">What is the function of mitochondria?</p>
        <span className="pm-hint">Tap to flip</span>
      </div>
      <div className="pm-marks">
        <span className="pm-mark learn">Still learning</span>
        <span className="pm-mark know">I know this</span>
      </div>
    </div>
  )
}

function QuizScreen() {
  const options = ["Oxygen", "Carbon dioxide", "Nitrogen", "Hydrogen"]
  return (
    <div className="pm-screen" data-subj="biology">
      <div className="pm-bar">
        <span className="eyebrow">Question 3 of 10</span>
        <span className="pm-score">2 right</span>
      </div>
      <Track marks={["is-right", "is-right", null, null, null, null, null, null, null, null]} current={2} label="" />
      <p className="pm-q left">Which gas do plants absorb for photosynthesis?</p>
      <div className="pm-opts">
        {options.map((text, i) => (
          <span className={"pm-opt" + (i === 1 ? " correct" : "")} key={text}>
            <i>{String.fromCharCode(65 + i)}</i>
            {text}
            {i === 1 && <IconCheck size={13} />}
          </span>
        ))}
      </div>
    </div>
  )
}

const HOME_ROWS = [
  { id: "maths", name: "Mathematics", known: 31, learning: 6, total: 60 },
  { id: "chemistry", name: "Chemistry", known: 18, learning: 4, total: 60 },
  { id: "history", name: "History", known: 9, learning: 3, total: 60 },
]

function HomeScreen() {
  return (
    <div className="pm-screen">
      <div className="pm-welcome">
        <Mascot size={36} />
        <b>Good evening</b>
      </div>
      <div className="pm-next" data-subj="physics">
        <span className="subject-chip pm-chip"><SubjectModel subject="physics" size={24} /></span>
        <div>
          <span className="eyebrow">Next up</span>
          <b>Energy stores</b>
          <Meter known={14} learning={3} total={24} label="" />
        </div>
      </div>
      <div className="pm-rows">
        {HOME_ROWS.map((r) => (
          <div className="pm-row" data-subj={r.id} key={r.id}>
            <SubjectModel subject={r.id} size={18} />
            <span>{r.name}</span>
            <Meter known={r.known} learning={r.learning} total={r.total} label="" />
          </div>
        ))}
      </div>
      <div className="pm-streak">
        <Model name="flame" size={18} /> 5-day streak
      </div>
    </div>
  )
}

const SCREENS = { cards: CardsScreen, quiz: QuizScreen, home: HomeScreen }

export default function PhoneMock({ screen = "cards", className = "" }) {
  const Screen = SCREENS[screen] || CardsScreen
  return (
    <div className={"phone" + (className ? " " + className : "")} aria-hidden="true">
      <div className="phone-notch" />
      <div className="phone-inner">
        <Screen />
      </div>
    </div>
  )
}
