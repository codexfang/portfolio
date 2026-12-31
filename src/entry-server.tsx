import { renderToString } from 'react-dom/server'
import App from './App'
export { site } from './data/site'
export { roles, datesOf } from './data/experience'
export { projects } from './data/projects'
export { stops, titleOf, to } from './data/stops'
export const render = () => renderToString(<App />)
