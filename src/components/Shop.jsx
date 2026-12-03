import { useMemo, useState } from "react"
import Model from "../models"
import { IconArrowLeft, IconCheck } from "./icons"
import { CURRENCY, SHOP, SHOP_CATEGORIES, computeGame, buyItem, setEquipped } from "../gamification.js"

function ItemPreview({ item }) {
  if (item.type === "avatar") return <Model name={item.value} size={72} className="shop-preview-avatar" />
  if (item.type === "title") return <span className="shop-preview-title">{item.value}</span>
  return <span className={"shop-preview-banner pbanner-" + item.value} />
}

/** The item shop: spend Gems earned from studying on avatars, titles and banners. */
export default function Shop({ onExit, onChange }) {
  const [cat, setCat] = useState("avatar")
  const [tick, setTick] = useState(0)
  const [flash, setFlash] = useState(null)

  const g = useMemo(() => computeGame(), [tick])
  const owned = new Set(g.game.owned)
  const equipped = g.game.equipped
  const items = SHOP.filter((i) => i.type === cat)

  const refresh = () => {
    setTick((t) => t + 1)
    if (onChange) onChange()
  }

  const doBuy = (item) => {
    const res = buyItem(item.id)
    if (res.ok) {
      setFlash({ msg: `${item.label} is yours, and it's now on your profile.`, ok: true })
      refresh()
    } else if (res.reason === "poor") {
      setFlash({ msg: `Not enough ${CURRENCY.name} yet. Keep studying to earn more.`, ok: false })
    }
  }

  const doEquip = (item, isEquipped) => {
    setEquipped(item.type, isEquipped ? null : item.id)
    refresh()
  }

  return (
    <div className="page shop">
      <header className="page-head">
        <div>
          <h1 className="page-title">Shop</h1>
          <p className="page-sub">Spend the {CURRENCY.name} you earn from studying on avatars, titles and profile banners.</p>
        </div>
        <button className="btn ghost" onClick={onExit}>
          <IconArrowLeft size={15} /> Back
        </button>
      </header>

      <div className="shop-bar">
        <div className="chips" role="tablist" aria-label="Kind of item">
          {SHOP_CATEGORIES.map((c) => (
            <button key={c.type} role="tab" aria-selected={cat === c.type} className={"chip" + (cat === c.type ? " active" : "")} onClick={() => setCat(c.type)}>
              {c.label}
            </button>
          ))}
        </div>
        <p className="shop-balance" title={`Your ${CURRENCY.name}`}>
          <Model name="gem" size={24} /> <b>{g.balance.toLocaleString()}</b> {CURRENCY.name}
        </p>
      </div>

      {flash && (
        <p className={"shop-flash " + (flash.ok ? "ok" : "bad")} role="status">
          {flash.msg}
        </p>
      )}

      <ul className="shop-grid">
        {items.map((item) => {
          const isOwned = owned.has(item.id)
          const isEquipped = equipped[item.type] === item.id
          const affordable = g.balance >= item.price
          return (
            <li key={item.id} className={"shop-item" + (isEquipped ? " equipped" : "")}>
              <div className="shop-item-preview">
                <ItemPreview item={item} />
              </div>
              <p className="shop-item-name">{item.label}</p>
              {isOwned ? (
                <button className={"btn" + (isEquipped ? " is-equipped" : "")} onClick={() => doEquip(item, isEquipped)}>
                  {isEquipped ? (
                    <>
                      <IconCheck size={14} /> In use
                    </>
                  ) : (
                    "Use"
                  )}
                </button>
              ) : (
                <button className="btn primary" onClick={() => doBuy(item)} disabled={!affordable}>
                  {affordable ? `Buy for ${item.price.toLocaleString()}` : `${(item.price - g.balance).toLocaleString()} more needed`}
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
