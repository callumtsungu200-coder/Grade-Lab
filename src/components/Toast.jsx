import { AnimatePresence, motion } from 'motion/react'
import { toastMotion } from '../ui/motion'
import { useEffect, useState } from 'react'

export default function Toast({ toast }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!toast) return
    setVisible(true)
    const t = setTimeout(() => setVisible(false), 2200)
    return () => clearTimeout(t)
  }, [toast])

  return (
    <AnimatePresence>
      {visible && toast && (
        <motion.div
          className="toast"
          role="status"
          {...toastMotion}
        >
          {toast.msg}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
