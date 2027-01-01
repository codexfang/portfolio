import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import App from './App'
import Guides from './components/Guides'
export { site } from './data/site'
export { roles, datesOf } from './data/experience'
export { projects } from './data/projects'
export { stops, titleOf, to } from './data/stops'
export const render = () => renderToString(<App />)
export { guides, page as guidesPage } from './data/guides'
export const renderGuides = (id?: string) => renderToStaticMarkup(<Guides id={id} />)
