import { For } from 'solid-js'

import type { HydrationFixture } from './fixture'

import { sectionId } from './fixture'

/**
 * Every component's hydration fixture (components/<name>.tsx), by file name.
 * The same eager glob runs on the server (entry-server.tsx, through Vite's SSR
 * loader) and in the browser (entry-client.tsx), so both sides render the same
 * tree in the same order.
 */
export const fixtures = Object.entries(
	import.meta.glob<HydrationFixture>('./components/*.tsx', { eager: true }),
)
	.map(([file, fixture]) => ({
		name: file.slice('./components/'.length, -'.tsx'.length),
		...fixture,
	}))
	.sort((a, b) => a.name.localeCompare(b.name))

/**
 * Styled components rendered on the server and hydrated in a browser: each must
 * claim its server nodes (no hydration key miss) and stay live.
 */
export function App() {
	return (
		<main>
			<For each={fixtures}>
				{({ name, Fixture }) => (
					<section data-testid={sectionId(name)}>
						<Fixture />
					</section>
				)}
			</For>
		</main>
	)
}
