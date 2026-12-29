import { layers } from '@celados/glaze/vite'
import { cloudflare } from '@cloudflare/vite-plugin'
import solid from '@solidjs/vite-plugin'
import { stylex } from '@stylexjs/stylex/vite'
import { fileRoutes } from 'filesystem-routing/vite'
import { resolve } from 'node:path'
import { defineConfig } from 'vite-plus'

import { clientBuildOnce } from './tooling/client-build-once'

// The build of a production Solid start app on Workers, with a `prose` layer of
// its own below StyleX. Its Solid overrides and StyleX alias are in
// package.json.
const dir = import.meta.dirname
const SOLID = ['solid-js', '@solidjs/web', '@solidjs/router', '@solidjs/meta']

export default defineConfig({
	root: dir,
	plugins: [
		cloudflare({
			viteEnvironment: { name: 'ssr' },
			types: { generate: false },
		}),
		stylex({ layers: { before: [...layers.before, 'prose'] } }),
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
		fileRoutes({ types: true, httpMethods: true }),
		clientBuildOnce(),
	],
	builder: { sharedPlugins: true },
	tsconfig: resolve(dir, 'tsconfig.json'),
	resolve: { tsconfigPaths: true },
	optimizeDeps: { exclude: SOLID },
	ssr: { optimizeDeps: { exclude: SOLID } },
	build: { target: 'esnext', assetsInlineLimit: 0 },
})
