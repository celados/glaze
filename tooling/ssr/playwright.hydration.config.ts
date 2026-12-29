import { defineConfig } from '@playwright/test'
import { resolve } from 'node:path'

import { worktreePort } from '../../scripts/worktree.mjs'
import { ciPolicy } from '../playwright-ci'

const hydrationPort = worktreePort('ssrHydration')

// Styled components server-rendered with the hydratable compile, then hydrated
// in the browser (tests/ssr/hydration). The vitest gate (solid.config.ts) only
// renders: its compile is not hydratable.
export default defineConfig({
	testDir: '../../tests/ssr/hydration',
	// hydration.spec.ts (every fixture) and components/<name>.spec.ts.
	testMatch: '**/*.spec.ts',
	fullyParallel: true,
	// CI pods on celados-linux see the host's cores but are capped at 4 CPUs; the default
	// (cores / 2) oversubscribes them and 30s action timeouts fire on stability waits.
	workers: process.env.CI ? 2 : undefined,
	...ciPolicy('ssr-hydration'),
	use: {
		baseURL: `http://localhost:${hydrationPort}`,
		channel: 'chromium',
		// Space-separated extra Chrome flags. Slow-runner emulation (see CI, no GPU):
		// GLAZE_CHROME_ARGS='--use-angle=swiftshader --disable-gpu' GLAZE_CPU_THROTTLE=4
		launchOptions: {
			args: (process.env.GLAZE_CHROME_ARGS ?? '').split(' ').filter(Boolean),
		},
	},
	webServer: {
		command: 'node tests/ssr/hydration/server.mjs',
		env: { GLAZE_SSR_PORT: String(hydrationPort) },
		cwd: resolve(import.meta.dirname, '../..'),
		url: `http://localhost:${hydrationPort}/`,
		reuseExistingServer: false,
	},
})
