import { ensureStorybook } from '../scripts/storybook-server.mjs'

// Local Playwright runs get their Storybook dev server from the same lifecycle as
// `bun run sb:ensure`: reused only when it identifies as this worktree's, otherwise
// started, otherwise this throws and no test runs.
export default async function globalSetup() {
	const server = await ensureStorybook()
	console.log(
		`storybook ${server.started ? 'started' : 'reused'} ${server.url}`,
	)
}
