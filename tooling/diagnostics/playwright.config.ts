import { defineConfig } from '@playwright/test'
import { resolve } from 'node:path'

import {
	storybookDevCommand,
	storybookPort,
} from '../../scripts/storybook-server.mjs'
import { ciPolicy } from '../playwright-ci'

// The Solid dev-diagnostics sweep (tests/diagnostics): needs the Storybook DEV
// server (the production build has no diagnostics). Locally it comes from the global
// setup (`sb:ensure`, identity-checked: never another worktree's server);
// GLAZE_STORYBOOK_URL targets a server that is already running.
const port = storybookPort()
const baseURL = process.env.GLAZE_STORYBOOK_URL ?? `http://127.0.0.1:${port}`
const ensuredLocally = !process.env.GLAZE_STORYBOOK_URL && !process.env.CI

export default defineConfig({
	globalSetup: ensuredLocally
		? resolve(import.meta.dirname, '../storybook-global-setup.ts')
		: undefined,
	testDir: '../../tests/diagnostics',
	testMatch: '*.spec.ts',
	workers: 1,
	...ciPolicy('diagnostics'),
	// One sweep is one long test: a second pass would outlast the CI job, which
	// is then cancelled before it reports the first pass's findings.
	retries: 0,
	use: {
		baseURL,
		viewport: { width: 1000, height: 800 },
		channel: 'chromium',
	},
	webServer:
		process.env.GLAZE_STORYBOOK_URL || ensuredLocally
			? undefined
			: {
					command: storybookDevCommand(port),
					cwd: resolve(import.meta.dirname, '../..'),
					url: `${baseURL}/index.json`,
					timeout: 180_000,
					reuseExistingServer: false,
					gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
				},
})
