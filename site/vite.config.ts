import { layers } from '@celados/glaze/vite'
import { cloudflare } from '@cloudflare/vite-plugin'
import solid from '@solidjs/vite-plugin'
import { stylex } from '@stylexjs/stylex/vite'
import { fileRoutes } from 'filesystem-routing/vite'
import { defineConfig } from 'vite-plus'

import { clientBuildOnce } from '../verification/start/tooling/client-build-once'
import { changelogModule } from './vite/changelog'
import { exampleCode } from './vite/example-code'
import { patternSource } from './vite/pattern-source'

// The Glaze site (docs/site.md): Solid 2 start mode, server-rendered per
// request on the Worker behind ui.celados.com. The shape is
// verification/start/'s (its tooling/ is shared, not copied); see that config for what each piece prevents.
const dir = import.meta.dirname
const repo = `${dir}/..`

// A second, pre-bundled copy of Solid fails context lookups during SSR; one of
// UI SDK loses part stores. Keep both out of the optimizer everywhere.
const UNBUNDLED = [
	'solid-js',
	'@solidjs/web',
	'@solidjs/router',
	'@solidjs/meta',
	'@ui-sdk/core',
	'@ui-sdk/solid',
]
// Routes are lazy chunks the scanner cannot reach from the entry; scanning them
// up front keeps `dev` from re-optimizing (and reloading) mid-request.
const SCAN = ['src/{app,document}.tsx', 'src/routes/**/*.{ts,tsx}']

export default defineConfig({
	root: dir,
	cacheDir: '../node_modules/.vite-site',
	plugins: [
		// Cloudflare adopts the SSR environment before Solid installs its Worker
		// entry: dev, build and preview all run in workerd.
		cloudflare({ viteEnvironment: { name: 'ssr' }, persistState: false }),
		exampleCode(),
		changelogModule(repo),
		patternSource(`${repo}/patterns`),
		stylex({ layers }),
		solid({
			start: {
				app: './src/app.tsx',
				document: './src/document.tsx',
				middleware: './src/middleware.ts',
				serverSetup: './src/instrument.ts',
			},
			ssr: true,
			extensions: ['.jsx', '.tsx'],
			exclude: ['src/worker.ts'],
		}),
		// Uppercase exports of a route file are its HTTP handlers (the `.md` twins).
		fileRoutes({ types: true, httpMethods: true }),
		clientBuildOnce(),
	],
	// A pattern's examples import it as an app does once it is copied in
	// (`~/patterns/…`): the site reads the repository's patterns/ in place.
	resolve: { alias: { '~/patterns': `${repo}/patterns` } },
	builder: { sharedPlugins: true },
	optimizeDeps: { exclude: UNBUNDLED, entries: SCAN },
	// The server's dependency scan reads the same entries (per environment: the
	// top-level `ssr.optimizeDeps` no longer takes `entries`).
	environments: {
		client: {
			build: {
				// Inline small shared client chunks to cut per-page JS requests (~140 → ~62)
				// and hydration latency; kept off SSR so Worker upload size stays flat.
				rolldownOptions: {
					preserveEntrySignatures: false,
					output: {
						format: 'es',
						codeSplitting: {
							inlineChunks: {
								maxSize: 10 * 1024,
							},
						},
					},
				},
			},
		},
		ssr: { optimizeDeps: { exclude: UNBUNDLED, entries: SCAN } },
	},
	server: { host: '127.0.0.1', port: 6020 },
	build: { target: 'esnext', assetsInlineLimit: 0 },
})
