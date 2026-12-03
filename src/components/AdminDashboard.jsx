import { useEffect, useMemo, useState } from "react"
import { motion, AnimatePresence } from "motion/react"
import { overlayMotion, sheetMotion } from "../ui/motion"
import { IconArrowLeft, IconArrowRight, IconClose, IconEdit, IconRefresh, IconTrash } from "./icons"
import { fetchAllProfiles, updateProfileAccess, deleteUser, updateUserDetails } from "../supabaseClient.js"
import { OWNER_EMAILS, PRICE_MONTHLY } from "../supabaseConfig.js"

// Password gate for the destructive "remove account" action. This is a
// convenience confirmation only — the real protection is that the database
// function refuses to delete unless you are signed in as the owner account.
const DELETE_PASSWORD = "callum2011"

// Access options shown in the per-user dropdown. Each maps to a paid flag + plan.
const OPTIONS = [
  { value: "free", label: "Free plan (5 sets)", paid: false, plan: "free" },
  { value: "monthly", label: "Monthly", paid: true, plan: "monthly" },
  { value: "annual", label: "Annual", paid: true, plan: "annual" },
  { value: "comp", label: "Full access, free (comp)", paid: true, plan: "comp" },
]

function currentValue(p) {
  if (!p.paid) return "free"
  return OPTIONS.some((o) => o.value === p.plan) ? p.plan : "comp"
}

// The one subscription price, in pence, read from the price customers are
// shown ("99p" is pence; "£1.49" or a bare "1.49" is pounds). Used only for
// the revenue estimate, so the estimate can't drift from the real price.
function priceInPence(label) {
  const text = String(label)
  const amount = parseFloat(text.replace(/[^\d.]/g, ""))
  if (!Number.isFinite(amount)) return null
  const inPence = /\d\s*p\b/i.test(text) && !text.includes("£")
  return Math.round(inPence ? amount : amount * 100)
}
const MONTHLY_PENCE = priceInPence(PRICE_MONTHLY)

function fullName(p) {
  const n = `${p.first_name || ""} ${p.last_name || ""}`.trim()
  return n || "—"
}

function formatDate(iso) {
  if (!iso) return "—"
  const d = new Date(iso)
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
}

export default function AdminDashboard({ user, onExit }) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [query, setQuery] = useState("")
  const [savingId, setSavingId] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null) // row awaiting confirmation
  const [pw, setPw] = useState("")
  const [confirmEmail, setConfirmEmail] = useState("")
  const [pwError, setPwError] = useState("")
  const [deleting, setDeleting] = useState(false)
  const [editRow, setEditRow] = useState(null) // row being edited
  const [form, setForm] = useState({ first_name: "", last_name: "", email: "" })
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState("")

  const ownerSet = OWNER_EMAILS.map((e) => e.toLowerCase())

  const openEdit = (row) => {
    setEditRow(row)
    setForm({ first_name: row.first_name || "", last_name: row.last_name || "", email: row.email || "" })
    setEditError("")
  }
  const closeEdit = () => {
    if (savingEdit) return
    setEditRow(null)
    setEditError("")
  }
  const saveEdit = async () => {
    const email = form.email.trim()
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEditError("That email doesn't look valid.")
      return
    }
    setSavingEdit(true)
    setEditError("")
    const { ok, error } = await updateUserDetails(editRow.id, {
      email: email || null,
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
    })
    setSavingEdit(false)
    if (!ok) {
      setEditError(error || "Could not save changes.")
      return
    }
    setRows((rs) =>
      rs.map((r) =>
        r.id === editRow.id
          ? { ...r, first_name: form.first_name.trim(), last_name: form.last_name.trim(), email: email || r.email }
          : r,
      ),
    )
    setEditRow(null)
  }

  const openDelete = (row) => {
    setPendingDelete(row)
    setPw("")
    setConfirmEmail("")
    setPwError("")
  }
  const closeDelete = () => {
    if (deleting) return
    setPendingDelete(null)
    setPw("")
    setConfirmEmail("")
    setPwError("")
  }
  const emailMatches =
    pendingDelete && confirmEmail.trim().toLowerCase() === (pendingDelete.email || "").trim().toLowerCase()
  const confirmDelete = async () => {
    if (!emailMatches) {
      setPwError("The email you typed doesn't match this account.")
      return
    }
    if (pw !== DELETE_PASSWORD) {
      setPwError("Incorrect admin password.")
      return
    }
    setDeleting(true)
    setPwError("")
    const { ok, error } = await deleteUser(pendingDelete.id)
    setDeleting(false)
    if (!ok) {
      setPwError(error || "Could not delete this account.")
      return
    }
    setRows((rs) => rs.filter((r) => r.id !== pendingDelete.id))
    setPendingDelete(null)
    setPw("")
  }

  const load = async () => {
    setLoading(true)
    setError("")
    const { data, error } = await fetchAllProfiles()
    if (error) setError(error)
    setRows(data)
    setLoading(false)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const changeAccess = async (row, value) => {
    const opt = OPTIONS.find((o) => o.value === value)
    if (!opt) return
    setSavingId(row.id)
    // Optimistic update
    setRows((rs) => rs.map((r) => (r.id === row.id ? { ...r, paid: opt.paid, plan: opt.plan } : r)))
    const { error } = await updateProfileAccess(row.id, { paid: opt.paid, plan: opt.plan })
    if (error) {
      setError(error)
      load() // revert to truth
    }
    setSavingId(null)
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return rows
    return rows.filter(
      (r) =>
        (r.email || "").toLowerCase().includes(q) ||
        fullName(r).toLowerCase().includes(q),
    )
  }, [rows, query])

  const stats = useMemo(() => {
    const total = rows.length
    const paying = rows.filter((r) => r.paid && r.plan !== "comp").length
    const monthly = rows.filter((r) => r.paid && r.plan === "monthly").length
    const annual = rows.filter((r) => r.paid && r.plan === "annual").length
    // There is one plan, so every paying account is counted at its monthly
    // price. This is a guess from the paid flags, not money Stripe has taken.
    const mrr = MONTHLY_PENCE === null ? null : (paying * MONTHLY_PENCE) / 100
    return { total, paying, monthly, annual, mrr }
  }, [rows])

  const isOwner = OWNER_EMAILS.map((e) => e.toLowerCase()).includes((user?.email || "").toLowerCase())

  if (!isOwner) {
    return (
      <div className="admin">
        <div className="admin-inner">
          <p className="form-error">This dashboard is for the owner account only.</p>
          <button type="button" className="btn" onClick={onExit}><IconArrowLeft size={14} /> Back</button>
        </div>
      </div>
    )
  }

  const statCards = [
    ["Accounts", stats.total],
    ["Paying", stats.paying],
    ["Monthly", stats.monthly],
    ["Annual", stats.annual],
    [`Est. monthly (${PRICE_MONTHLY} × paying)`, stats.mrr === null ? "—" : `£${stats.mrr.toFixed(2)}`],
  ]

  return (
    <div className="admin">
      <div className="admin-inner">
        <header className="page-head">
          <div>
            <h1 className="page-title">Owner dashboard</h1>
            <p className="page-sub">Signed in as {user.email}</p>
          </div>
          <div className="admin-head-actions">
            <button type="button" className="btn ghost" onClick={load} disabled={loading}><IconRefresh size={14} /> Refresh</button>
            <button type="button" className="btn" onClick={onExit}>Back to studying <IconArrowRight size={14} /></button>
          </div>
        </header>

        <div className="admin-stats">
          {statCards.map(([label, value]) => (
            <div className="panel admin-stat" key={label}>
              <span className="eyebrow">{label}</span>
              <span className="figure">{value}</span>
            </div>
          ))}
        </div>

        <input
          className="input admin-search"
          placeholder="Search by name or email"
          aria-label="Search accounts by name or email"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        {error && <p className="form-error">{error}</p>}
        {loading ? (
          <p className="admin-empty">Loading accounts…</p>
        ) : filtered.length === 0 ? (
          <p className="admin-empty">No accounts found.</p>
        ) : (
          <div className="panel flush admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Joined</th>
                  <th>Access</th>
                  <th><span className="admin-sr">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <motion.tr key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <td data-label="Name">{fullName(r)}</td>
                    <td data-label="Email" className="admin-email">{r.email || "—"}</td>
                    <td data-label="Joined">{formatDate(r.created_at)}</td>
                    <td data-label="Access">
                      <span className={"access-pill " + (r.paid ? "on" : "off")}>
                        <select
                          value={currentValue(r)}
                          onChange={(e) => changeAccess(r, e.target.value)}
                          disabled={savingId === r.id}
                          aria-label={`Access for ${r.email || fullName(r)}`}
                        >
                          {OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                          ))}
                        </select>
                        {savingId === r.id && <span className="saving-dot">Saving…</span>}
                      </span>
                    </td>
                    <td data-label="" className="admin-actions-cell">
                      {ownerSet.includes((r.email || "").toLowerCase()) ? (
                        <span className="tag">Owner</span>
                      ) : (
                        <div className="row-actions">
                          <button type="button" className="icon-btn" onClick={() => openEdit(r)} aria-label={`Edit ${r.email}`} title="Edit">
                            <IconEdit size={15} />
                          </button>
                          <button type="button" className="icon-btn admin-remove" onClick={() => openDelete(r)} aria-label={`Remove ${r.email}`} title="Remove">
                            <IconTrash size={15} />
                          </button>
                        </div>
                      )}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="admin-note">
          Changes save instantly. Access is enforced by the database — only this owner account can view, edit or remove other accounts.
          {" "}Est. monthly is an estimate, not Stripe revenue: it counts every Paying account at {PRICE_MONTHLY} a month, whatever Stripe actually collected.
        </p>
      </div>

      <AnimatePresence>
        {editRow && (
          <motion.div className="modal-overlay" onClick={closeEdit} {...overlayMotion}>
            <motion.div className="modal-card admin-modal" role="dialog" aria-modal="true" aria-label="Edit account" onClick={(e) => e.stopPropagation()} {...sheetMotion}>
              <button type="button" className="modal-close" onClick={closeEdit} aria-label="Close"><IconClose size={18} /></button>
              <h2 className="modal-title">Edit account</h2>
              <label className="admin-field">
                <span className="eyebrow">First name</span>
                <input className="input" type="text" value={form.first_name} onChange={(e) => setForm((f) => ({ ...f, first_name: e.target.value }))} />
              </label>
              <label className="admin-field">
                <span className="eyebrow">Last name</span>
                <input className="input" type="text" value={form.last_name} onChange={(e) => setForm((f) => ({ ...f, last_name: e.target.value }))} />
              </label>
              <label className="admin-field">
                <span className="eyebrow">Email (login)</span>
                <input className="input" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
              </label>
              {editError && <p className="form-error">{editError}</p>}
              <div className="admin-modal-actions">
                <button type="button" className="btn" onClick={closeEdit} disabled={savingEdit}>Cancel</button>
                <button type="button" className="btn primary" onClick={saveEdit} disabled={savingEdit}>
                  {savingEdit ? "Saving…" : "Save changes"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {pendingDelete && (
          <motion.div className="modal-overlay" onClick={closeDelete} {...overlayMotion}>
            <motion.div className="modal-card admin-modal" role="dialog" aria-modal="true" aria-label="Remove this account" onClick={(e) => e.stopPropagation()} {...sheetMotion}>
              <button type="button" className="modal-close" onClick={closeDelete} aria-label="Close"><IconClose size={18} /></button>
              <h2 className="modal-title">Remove this account?</h2>
              <p className="del-target">
                <b>{fullName(pendingDelete)}</b>
                <span>{pendingDelete.email}</span>
              </p>
              <p className="form-error">
                This permanently deletes their account, progress and leaderboard entry. It cannot be undone.
              </p>
              <label className="admin-field">
                <span className="eyebrow">1. Type this account&apos;s email to confirm</span>
                <input
                  className="input"
                  type="email"
                  value={confirmEmail}
                  autoFocus
                  placeholder={pendingDelete.email}
                  onChange={(e) => { setConfirmEmail(e.target.value); setPwError("") }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") closeDelete()
                  }}
                />
              </label>
              <label className="admin-field">
                <span className="eyebrow">2. Enter the admin password</span>
                <input
                  className="input"
                  type="password"
                  value={pw}
                  placeholder="Admin password"
                  onChange={(e) => { setPw(e.target.value); setPwError("") }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") confirmDelete()
                    if (e.key === "Escape") closeDelete()
                  }}
                />
              </label>
              {pwError && <p className="form-error">{pwError}</p>}
              <div className="admin-modal-actions">
                <button type="button" className="btn" onClick={closeDelete} disabled={deleting}>Cancel</button>
                <button type="button" className="btn danger" onClick={confirmDelete} disabled={deleting || !pw || !emailMatches}>
                  {deleting ? "Removing…" : "Delete account"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
