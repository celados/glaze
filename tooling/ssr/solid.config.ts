import { viteOptions } from '@celados/glaze/vite'
import solid from '@solidjs/vite-plugin'
import stylex from '@stylexjs/unplugin'
import { defineConfig } from 'vite-plus'

// Server-render gate: plain Node has no `window`, `document`
// or `matchMedia`, so a render-time browser global throws here.
export default defineConfig({
	plugins: [stylex.vite(viteOptions(process.cwd())), solid({ ssr: true })],
	resolve: { dedupe: ['solid-js', '@solidjs/web'] },
	test: {
		environment: 'node',
		// A case's first import compiles its whole module graph (a chart's takes seconds
		// on a busy runner), so the default 5 s measures the machine.
		testTimeout: 30_000,
		// Every module's render, each component's own cases
		// (tests/ssr/components/<module>.test.tsx), and the public layers' cases
		// (tests/ssr/layers: style lists, style merge).
		include: [
			'tests/ssr/solid.test.tsx',
			'tests/ssr/components/*.test.tsx',
			'tests/ssr/layers/*.test.tsx',
		],
		server: { deps: { inline: [/solid-js/, /@solidjs\/web/] } },
	},
})
