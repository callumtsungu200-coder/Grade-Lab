import { useEffect, useState } from "react"
import Empty from "./Empty"
import { IconArrowLeft } from "./icons"
import { fetchLeaderboard, isSupabaseConfigured } from "../supabaseClient.js"
import { computeGame } from "../gamification.js"

/** The leaderboard: students ranked by XP earned across every subject. */
export default function Leaderboard({ user, displayName, onExit }) {
  const [rows, setRows] = useState(null) // null = loading
  const [error, setError] = useState(null)
  const me = computeGame()

  useEffect(() => {
    let alive = true
    if (!isSupabaseConfigured || !user) {
      setRows([])
      setError("offline")
      return
    }
    fetchLeaderboard(50).then((res) => {
      if (!alive) return
      if (res.error) setError(res.error)
      setRows(res.data)
    })
    return () => {
      alive = false
    }
  }, [user])

  const myId = user?.id
  const myRank = rows && myId ? rows.findIndex((r) => r.id === myId) + 1 : 0

  return (
    <div className="page leaderboard">
      <header className="page-head">
        <div>
          <h1 className="page-title">Leaderboard</h1>
          <p className="page-sub">Ranked by XP earned across every subject.</p>
        </div>
        <button className="btn ghost" onClick={onExit}>
          <IconArrowLeft size={15} /> Back
        </button>
      </header>

      <section className="panel lb-you" aria-label="Your standing">
        <span className="lb-you-pos">{myRank > 0 ? `#${myRank}` : "–"}</span>
        <div className="lb-you-text">
          <p className="lb-you-name">{displayName}</p>
          <p className="lb-you-sub">
            Level {me.level} · {me.rank.name}
          </p>
        </div>
        <p className="lb-you-xp">
          <b>{me.xp.toLocaleString()}</b> XP
        </p>
      </section>

      {rows === null && <p className="lb-loading">Loading the board…</p>}

      {rows && rows.length > 0 && (
        <div className="panel flush">
          <ol className="lb-list">
            {rows.map((r, i) => (
              <li key={r.id} className={"lb-row" + (r.id === myId ? " me" : "") + (i < 3 ? " top" : "")}>
                <span className="lb-pos">{i + 1}</span>
                <span className="lb-name">{r.name || "Anonymous"}</span>
                <span className="lb-rank">{r.rank || ""}</span>
                <span className="lb-level">Lv {r.level ?? 1}</span>
                <span className="lb-xp">{(r.xp ?? 0).toLocaleString()} XP</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {rows && rows.length === 0 && (
        <div className="panel">
          {error === "offline" ? (
            <Empty title="Sign in to join the leaderboard">
              With a free account your XP is counted and you can see where you rank against other students.
            </Empty>
          ) : error ? (
            <Empty title="The leaderboard isn't switched on yet">
              One-time setup for the site owner: run <code>supabase-leaderboard.sql</code> in the Supabase SQL editor. After that
              everyone&apos;s scores appear here automatically.
            </Empty>
          ) : (
            <Empty title="No one is on the board yet">You could be first. Every card, quiz and exam question earns XP.</Empty>
          )}
        </div>
      )}
    </div>
  )
}
