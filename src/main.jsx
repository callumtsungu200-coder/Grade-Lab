import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { MotionRoot } from './ui/motion'
import './styles/index.css'

const root = createRoot(document.getElementById('root'))
const render = (node) =>
  root.render(
    <React.StrictMode>
      <MotionRoot>{node}</MotionRoot>
    </React.StrictMode>,
  )

// Development only: ?gallery=<name> previews screens that need an account
// or a particular moment (see src/dev/Gallery.jsx). The condition is a
// build-time constant, so none of it reaches the production bundle.
const gallery = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('gallery') : null
if (gallery !== null) {
  import('./dev/Gallery.jsx').then((m) => render(<m.default name={gallery} />))
} else {
  render(<App />)
}
