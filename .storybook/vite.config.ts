import solid from '@solidjs/vite-plugin'
import stylex from '@stylexjs/unplugin'
import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite-plus'

import { viteOptions } from '../src/vite.js'
import { verifyGraph } from '../tooling/verify-graph'

// Storybook's Vite config: stories are client-rendered Solid (no start mode,
// no SSR). StyleX gets the package's `viteOptions`, as a consumer app does.
const root = fileURLToPath(new URL('..', import.meta.url))
const SOLID = ['solid-js', '@solidjs/web']
// UI SDK ships ESM with a `solid` condition. Pre-bundling one entry (the test
// kit the preview loads on demand) would give it its own copy of core's
// kernel, and parts on the other copy lose their store.
const UI_SDK = ['@ui-sdk/core', '@ui-sdk/solid']

// Who is this server? `bun run sb:ensure` and the Playwright global setup
// (scripts/storybook-server.mjs) reuse a running server only when this answer
// names their worktree: ports come from a path hash and can collide.
// `nonce` is the launch id `ensure` passed in GLAZE_SB_NONCE (null when started by hand).
const identity = (): Plugin => ({
	name: 'glaze-sb-identity',
	configureServer(server) {
		server.middlewares.use('/__glaze-sb.json', (_req, res) => {
			res.setHeader('content-type', 'application/json')
			res.setHeader('cache-control', 'no-store')
			res.end(
				JSON.stringify({
					worktree: realpathSync(root),
					mode: 'dev',
					nonce: process.env.GLAZE_SB_NONCE ?? null,
					pid: process.pid,
				}),
			)
		})
	},
})

// Pin StyleX's built stylesheet to Storybook's preview entry (`iframe-*.css`),
// never a lazy story chunk's CSS (e.g. `verification/charts/oracle/frame.css`),
// which would otherwise receive StyleX's entire CSS bundle when it sorts first
// and leave every non-oracle story unstyled in the static build.
const stylexTarget = (() => {
	let asked = false
	let hit = false
	return {
		target(fileName: string) {
			asked = true
			const match = /(?:^|\/)iframe(?:-[^/]+)?\.css$/.test(fileName)
			hit ||= match
			return match
		},
		plugin: (): Plugin => ({
			name: 'glaze-sb-stylex-target',
			apply: 'build',
			buildStart() {
				asked = false
				hit = false
			},
			writeBundle() {
				if (asked && !hit)
					this.error(
						'StyleX cssInjectionTarget matched no iframe-*.css asset in the Storybook build; StyleX CSS would fall back to the first lazy CSS chunk.',
					)
			},
		}),
	}
})()

export default defineConfig({
	plugins: [
		stylex.vite({
			...viteOptions(root),
			cssInjectionTarget: stylexTarget.target,
		}),
		stylexTarget.plugin(),
		solid({ extensions: ['.jsx', '.tsx'] }),
		// A production build must carry one Solid runtime and no React.
		verifyGraph(),
		identity(),
	],
	resolve: {
		dedupe: ['solid-js', '@solidjs/web'],
		// Site examples a story shows (site/src/content/patterns/*/examples)
		// import their pattern as an app would: `~/patterns/…` (site/vite.config.ts).
		alias: { '~/patterns': `${root}patterns` },
	},
	optimizeDeps: { exclude: [...SOLID, ...UI_SDK] },
	server: {
		watch: { ignored: ['**/.scratch/**'] },
		// Transform the preview and every story at server start, in the background,
		// so the first e2e run after `sb:ensure` does not pay for it.
		warmup: {
			clientFiles: ['./.storybook/preview.tsx', './stories/**/*.stories.tsx'],
		},
	},
})
