import { useState } from 'react'
import { motion } from 'motion/react'
import Logo from './Logo.jsx'
import Dither from '../ui/Dither'
import { checkPassword } from '../auth.js'

/* The simple password screen, used only when Supabase accounts are not
   configured. */
export default function Gate({ onUnlock, onDemo }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState(false)

  const submit = (e) => {
    e.preventDefault()
    if (checkPassword(value)) {
      onUnlock()
    } else {
      setError(true)
      setValue('')
    }
  }

  return (
    <div className="gate brandfill">
      <Dither />
      <motion.div
        className="gate-card"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <div className="gate-brand"><Logo stacked /></div>
        <h1 className="gate-title">Enter the password</h1>
        <p className="gate-sub">It opens everything. Without it you can still look around a read-only demo.</p>

        <form onSubmit={submit} className="gate-form">
          <input
            type="password"
            className={'input' + (error ? ' is-invalid' : '')}
            placeholder="Password"
            aria-label="Password"
            aria-invalid={error}
            value={value}
            autoFocus
            onChange={(e) => {
              setValue(e.target.value)
              setError(false)
            }}
          />
          <button type="submit" className="btn big primary">Unlock</button>
        </form>

        {error && <p className="form-error gate-msg" role="alert">That password isn&apos;t right. Try again, or look around the demo.</p>}

        <p className="gate-or"><span>or</span></p>
        <button type="button" className="btn big gate-demo" onClick={onDemo}>
          Look around the demo
        </button>
      </motion.div>
    </div>
  )
}
