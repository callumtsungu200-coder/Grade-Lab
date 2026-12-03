import Model from '../models'
import Logo from './Logo.jsx'
import NoticesButton, { type Notice } from './NoticesButton'
import { IconMenu, IconSearch } from './icons'

export type { Notice }

export interface TopBarProps {
  onMenu: () => void
  onHome: () => void
  onSearch: () => void
  notices: Notice[]
  profileName: string
  avatar?: string | null
  onProfile: () => void
}

/**
 * The bar across the top on phones and tablets, where the sidebar is a
 * drawer: menu, logo, search, notifications and your profile. On desktop
 * the sidebar holds all of these and this bar is hidden.
 */
export default function TopBar({ onMenu, onHome, onSearch, notices, profileName, avatar, onProfile }: TopBarProps) {
  const initial = (profileName || 'You').trim().charAt(0).toUpperCase()
  return (
    <header className="topbar">
      <button type="button" className="icon-btn" onClick={onMenu} aria-label="Open menu">
        <IconMenu size={18} />
      </button>
      <button type="button" className="topbar-brand" onClick={onHome} aria-label="Grade Lab, go to home">
        <Logo />
      </button>
      <span className="topbar-space" />
      <button type="button" className="icon-btn" onClick={onSearch} aria-label="Search">
        <IconSearch size={17} />
      </button>
      <NoticesButton notices={notices} />
      <button type="button" className={'avatar-btn' + (avatar ? ' has-model' : '')} onClick={onProfile} aria-label={`${profileName}: open profile`}>
        {avatar ? <Model name={avatar} size={26} /> : initial}
      </button>
    </header>
  )
}
