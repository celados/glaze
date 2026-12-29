import { layers, viteOptions } from '@celados/glaze/vite'
import { cloudflare } from '@cloudflare/vite-plugin'
import solid from '@solidjs/vite-plugin'
import stylex from '@stylexjs/unplugin'
import { fileRoutes } from 'filesystem-routing/vite'
import { resolve } from 'node:path'
import { defineConfig } from 'vite-plus'

import { clientBuildOnce } from './tooling/client-build-once'
import { stylexEntryCss } from './tooling/stylex-entry-css'

// The build of a production Solid start app on Workers, with a `prose` layer of
// its own below StyleX. Its Solid overrides and StyleX alias are in
// package.json; stylexEntryCss pins the client and SSR builds
// (tooling/stylex-entry-css.ts).
const dir = import.meta.dirname
const SOLID = ['solid-js', '@solidjs/web', '@solidjs/router', '@solidjs/meta']
const entryCss = stylexEntryCss({
	client: 'virtual_solid-ssr-entry-client',
	ssr: 'virtual_solid-ssr-handler-impl',
})

export default defineConfig({
	root: dir,
	plugins: [
		cloudflare({
			viteEnvironment: { name: 'ssr' },
			types: { generate: false },
		}),
		stylex.vite({
			...viteOptions(dir),
			useCSSLayers: { ...layers, before: [...layers.before, 'prose'] },
			cssInjectionTarget: entryCss.target,
			aliases: { '@/*': [resolve(dir, 'src/*')] },
		}),
		entryCss.plugin,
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
