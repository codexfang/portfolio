import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

const root = document.getElementById('root')!
// The build writes the whole page into #root, so visitors and crawlers read it before any script runs.
if (root.firstElementChild) hydrateRoot(root, <App />)
else createRoot(root).render(<App />)
