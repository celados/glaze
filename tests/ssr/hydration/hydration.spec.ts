import { readdirSync } from 'node:fs'

import { expect, test } from './diagnostics'
import { claimedAll, hydrated, watchWarnings } from './hydration'

/** The fixture files app.tsx collects. */
const fixtures = readdirSync(new URL('components', import.meta.url))
	.filter((file) => file.endsWith('.tsx'))
	.map((file) => file.slice(0, -'.tsx'.length))

// Every fixture (components/<name>.tsx) must claim the nodes the server
// rendered (a key miss leaves the server node inert and builds a detached
// one), with no hydration warning. A component's own server HTML and
// behavior after hydration are in components/<name>.spec.ts.
test('every fixture hydrates its server nodes', async ({ page }) => {
	const warnings = watchWarnings(page)
	await hydrated(page)
	const claimed = await claimedAll(page)
	expect(Object.keys(claimed).sort()).toEqual(fixtures.sort())
	for (const [name, { count, connected }] of Object.entries(claimed)) {
		expect.soft(count, `${name}: server nodes found`).toBeGreaterThan(0)
		expect.soft(connected, `${name}: server nodes claimed`).toBe(true)
	}
	expect(warnings).toEqual([])
})
