import { createRoot } from 'react-dom/client'
import '@fontsource-variable/dm-sans/wght.css'
import '@fontsource-variable/dm-sans/wght-italic.css'
import { App } from './ui/App'
import './style.css'
createRoot(document.getElementById('root')!).render(<App />)
