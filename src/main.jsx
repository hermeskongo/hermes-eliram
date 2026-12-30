import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { HAS_PROFILE, loadProfile } from './data'
import './index.css'

const show = () =>
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  )

if (HAS_PROFILE) show()
else loadProfile().catch(() => {}).then(show)
