import { hydrate } from '@solidjs/web'

import { App, fixtures } from './app'
import { sectionId } from './fixture'

import '@stylexjs/stylex/sheet.css'
import './capture'

// Server nodes, per fixture, saved before hydration so a client remount
// cannot pass as reuse.
const original = Object.fromEntries(
	fixtures.map(({ name, claim }) => [
		name,
		[
			...document.querySelectorAll(
				`[data-testid="${sectionId(name)}"] :is(${claim})`,
			),
		],
	]),
)
const start = () => {
	hydrate(() => <App />, document.getElementById('app')!)
	Object.assign(window, { hydrationFixture: { original } })
}
// `?hold` keeps the page on its server HTML until the test calls
// `hydrateNow()`: what a form does before the client bundle has run.
if (new URLSearchParams(location.search).has('hold'))
	Object.assign(window, { hydrateNow: start })
else start()
