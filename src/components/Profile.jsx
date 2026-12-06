import { useMemo, useState } from "react"
import { motion, AnimatePresence } from "motion/react"
import Model from "../models"
import Dither from "../ui/Dither"
import { IconArrowLeft, IconClose, IconEdit } from "./icons"
import { overlayMotion, sheetMotion } from "../ui/motion"
import { computeGame, equippedAvatar, equippedTitle, equippedTheme, setPicture } from "../gamification.js"
import PicturePicker from "./study/PicturePicker"
import { LEADERBOARD_ON } from "../features"

/**
 * Profile: who you are in Grade Lab and what you have earned. Level and
 * XP, Gems to spend, and every badge. How well you know each subject is
 * on the Progress page; account settings are in Settings.
 */
export default function Profile({ name, onExit, onOpenShop, onOpenLeaderboard, onSaveName, onPicture, subjectIds = [] }) {
  const [pictureTick, setPictureTick] = useState(0)
  const [choosing, setChoosing] = useState(false)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const game = useMemo(() => computeGame(), [pictureTick])
  const choosePicture = (p) => {
    setPicture(p)
    setPictureTick((t) => t + 1)
    if (onPicture) onPicture()
  }
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState("")
  const openEdit = () => {
    setDraft(name && name !== "Guest" && name !== "You" ? name : "")
    setEditing(true)
  }
  const saveEdit = () => {
    const v = draft.trim()
    if (v && onSaveName) onSaveName(v)
    setEditing(false)
  }

  const initial = (name || "You").trim().charAt(0).toUpperCase()
  const avatar = equippedAvatar(game.game)
  const title = equippedTitle(game)
  const theme = equippedTheme(game)
  // Earned badges first, each group in its usual order.
  const badges = [...game.badges.filter((b) => b.unlocked), ...game.badges.filter((b) => !b.unlocked)]

  return (
    <div className="page profile">
      <header className="page-head">
        <div>
          <h1 className="page-title">Profile</h1>
          <p className="page-sub">Your level, your badges and what you can spend.</p>
        </div>
        <button className="btn ghost" onClick={onExit}>
          <IconArrowLeft size={15} /> Back
        </button>
      </header>

      <section className="panel profile-card" aria-label="You">
        <div className={"profile-banner" + (theme ? " pbanner-" + theme : " brandfill")} aria-hidden="true">
          {!theme && <Dither angle={90} />}
        </div>
        <span className={"profile-avatar" + (avatar ? " has-model" : "")}>{avatar ? <Model name={avatar} size={64} /> : initial}</span>
        <div className="profile-id">
          <div className="profile-name-row">
            <h2 className="profile-name">{name}</h2>
            <button className="icon-btn" onClick={openEdit} title="Change your name" aria-label="Change your name">
              <IconEdit size={15} />
            </button>
          </div>
          <p className="profile-rank">
            {title ? `${title}, ` : ""}
            {game.rank.name}
          </p>
          <button type="button" className="text-link profile-picture-btn" aria-expanded={choosing} onClick={() => setChoosing((c) => !c)}>
            {choosing ? "Done" : "Change picture"}
          </button>
        </div>
        {choosing && (
          <div className="profile-picker">
            <PicturePicker value={avatar} initial={initial} first={subjectIds} onChange={choosePicture} />
          </div>
        )}

        <div className="profile-stats">
          <div className="profile-level">
            <p className="eyebrow">Level {game.level}</p>
            <div className="level-bar" role="img" aria-label={`${game.levelProgress}% of the way to level ${game.level + 1}`}>
              <span style={{ width: game.levelProgress + "%" }} />
            </div>
            <p className="profile-note">
              {game.xpIntoLevel.toLocaleString()} of {game.xpForNextLevel.toLocaleString()} XP to level {game.level + 1}, {game.xp.toLocaleString()} XP in total
            </p>
          </div>
          <div className="profile-gems">
            <Model name="gem" size={34} />
            <p>
              <b>{game.balance.toLocaleString()}</b>
              <span>Gems to spend</span>
            </p>
          </div>
        </div>

        <div className="profile-actions">
          <button className="btn primary" onClick={onOpenShop}>
            Open the shop
          </button>
          {onOpenLeaderboard && (
            <button className="btn" onClick={onOpenLeaderboard}>
              Leaderboard
            </button>
          )}
        </div>
      </section>

      <section className="page-section" aria-label="Badges">
        <div className="section-head">
          <h2>Badges</h2>
          <span className="eyebrow">
            {game.unlockedCount} of {game.badgeTotal} earned
          </span>
        </div>
        <ul className="badge-grid">
          {badges.map((b) => (
            <li key={b.id} className={"badge-card" + (b.unlocked ? " earned" : "")}>
              <Model name={b.unlocked ? "badge" : "badge-locked"} size={40} />
              <span className="badge-card-name">{b.name}</span>
              <span className="badge-card-desc">{b.desc}</span>
            </li>
          ))}
        </ul>
      </section>

      <AnimatePresence>
        {editing && (
          <motion.div className="modal-overlay" {...overlayMotion} onClick={() => setEditing(false)}>
            <motion.div
              className="modal-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="name-title"
              {...sheetMotion}
              onClick={(e) => e.stopPropagation()}
            >
              <button type="button" className="modal-close" onClick={() => setEditing(false)} aria-label="Close">
                <IconClose size={18} />
              </button>
              <h2 className="modal-title" id="name-title">Change your name</h2>
              <p className="modal-text">This is how you appear on your profile{LEADERBOARD_ON ? " and the leaderboard" : ""}.</p>
              <input
                className="input"
                type="text"
                value={draft}
                maxLength={40}
                autoFocus
                placeholder="Enter your name"
                aria-label="Your name"
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveEdit()
                  if (e.key === "Escape") setEditing(false)
                }}
              />
              <div className="modal-actions">
                <button className="btn" onClick={() => setEditing(false)}>
                  Cancel
                </button>
                <button className="btn primary" onClick={saveEdit} disabled={!draft.trim()}>
                  Save name
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
