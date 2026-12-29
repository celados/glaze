import { defineConfig } from '@playwright/test'

import {
	storybookDevCommand,
	storybookPort,
} from './scripts/storybook-server.mjs'
import { worktreePort } from './scripts/worktree.mjs'
import { ciPolicy } from './tooling/playwright-ci'

// Semantic e2e against Storybook stories (`iframe.html?id=<story>`; helpers in
// tests/storybook/story.ts, conventions in docs/storybook.md). Locally the Storybook
// dev server of this worktree comes from the global setup (`sb:ensure`: reuse it only
// when its /__glaze-sb.json names this worktree, else start it, else fail naming the
// owner; the port is GLAZE_STORYBOOK_PORT or derived from the worktree path,
// scripts/worktree.mjs), so a run never tests another worktree's code. The server
// stays up for the next run (`bun run sb:stop`). CI starts its own (webServer, never
// reused). GLAZE_STORYBOOK_STATIC=true serves the built `storybook-static/` through
// the production Worker config (its own port slot, always started fresh);
// GLAZE_REMOTE=true with GLAZE_STORYBOOK_URL targets a server that is already running
// (the live site).
const isStatic = process.env.GLAZE_STORYBOOK_STATIC === 'true'
const port = isStatic ? worktreePort('storybookStatic') : storybookPort()
const baseURL = process.env.GLAZE_STORYBOOK_URL ?? `http://127.0.0.1:${port}`
const command = isStatic
	? `bunx wrangler dev --config .storybook/wrangler.jsonc --ip 127.0.0.1 --port ${port}`
	: storybookDevCommand(port)
const remote = process.env.GLAZE_REMOTE === 'true'
// Locally the dev server comes from sb:ensure (identity-checked), not from webServer.
const ensuredLocally = !remote && !isStatic && !process.env.CI
export default defineConfig({
	globalSetup: ensuredLocally
		? './tooling/storybook-global-setup.ts'
		: undefined,
	testDir: './tests',
	// tests/ssr runs under vitest (bun run test:ssr), not in the browser.
	testIgnore: ['ssr/**', 'diagnostics/**'],
	// Specs, and each component's conformance contract: a contract file runs
	// itself (`runContract`), so a new component adds a file and edits no list.
	testMatch: ['**/*.spec.ts', '**/conformance/*.contract.ts'],
	// One worker: motion and focus specs measure frames, and a second browser on
	// the same machine steals them. CI splits the suite across machines instead
	// (`--shard`, .github/workflows/ci.yml); fullyParallel lets a shard cut
	// between the tests of one file, so the large shared semantics files spread.
	fullyParallel: true,
	workers: 1,
	...ciPolicy('solid'),
	use: {
		baseURL,
		viewport: { width: 1000, height: 800 },
		// Chrome for Testing in new headless: the same browser as Chrome (clipboard,
		// pointer lock), under its own bundle id, so a run never holds the user's Chrome
		// (docs/storybook.md#browser).
		channel: 'chromium',
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure',
	},
	webServer:
		remote || ensuredLocally
			? undefined
			: {
					command,
					url: `${baseURL}/index.json`,
					timeout: 180_000,
					// CI and the static Worker always start their own.
					reuseExistingServer: false,
					// SIGTERM first so Vite closes its watchers; SIGKILL after 5 s.
					gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
				},
})
