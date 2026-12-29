import solid from '@solidjs/vite-plugin'
// Styled components server-rendered with the hydratable compile SolidStart
// uses, then hydrated by the browser (tests/ssr/hydration/hydration.spec.ts).
// The vitest SSR gate cannot cover this: the Solid plugin forces a
// non-hydratable compile under vitest.
import { stylex } from '@stylexjs/stylex/vite'
import { createServer as createHttpServer } from 'node:http'
import { createServer } from 'vite'

import { worktreePort } from '../../../scripts/worktree.mjs'
import { layers } from '../../../src/vite.js'

const vite = await createServer({
	configFile: false,
	plugins: [stylex({ layers }), solid({ ssr: true })],
	resolve: { dedupe: ['solid-js', '@solidjs/web'] },
	ssr: { noExternal: ['solid-js', '@solidjs/web'] },
	// Middleware mode has no index.html to scan, so without entries Vite finds
	// the client's dependencies one request at a time: a late one (capture.ts's
	// dynamic `@solidjs/diagnostics/browser`) re-optimizes the bundle, and the
	// pages already loading fail on "Outdated Optimize Dep" (a cold first run
	// failed, a rerun on the warm cache passed). The client entry is crawled up
	// front instead, so the first optimization already holds every dependency.
	// UI SDK stays unbundled, as in Storybook and the site: pre-bundled, a
	// deep import (`@ui-sdk/core/pagination`) and `@ui-sdk/solid` each got a
	// copy of core's kernel, and every part failed on a foreign store.
	optimizeDeps: {
		entries: [
			'tests/ssr/hydration/entry-client.tsx',
			'tests/ssr/hydration/components/*.tsx',
		],
		exclude: ['@ui-sdk/core', '@ui-sdk/solid'],
	},
	// HMR's WebSocket defaults to the fixed port 24678, which another
	// worktree's server may hold; it gets this worktree's own slot.
	server: {
		middlewareMode: true,
		hmr: { port: worktreePort('ssrHydrationHmr') },
	},
})
// In dev Vite puts CSS on the page with JavaScript, after the server's HTML has
// painted. A framework inlines it for the first paint, and so does this server;
// Vite's client takes the element over by its `data-vite-dev-id`.
async function styleTag() {
	const sheet = '@stylexjs/stylex/sheet.css'
	const { id } = await vite.pluginContainer.resolveId(sheet)
	const { code } = await vite.transformRequest(`${id}?direct`)
	return `<style data-vite-dev-id="${id}">${code}</style>`
}

const server = createHttpServer(async (request, response) => {
	const path = new URL(request.url, 'http://localhost').pathname
	if (path !== '/') {
		vite.middlewares(request, response, () => response.writeHead(404).end())
		return
	}
	try {
		const { render } = await vite.ssrLoadModule(
			'/tests/ssr/hydration/entry-server.tsx',
		)
		const html = await vite.transformIndexHtml(
			path,
			render().replace('</head>', `${await styleTag()}</head>`),
		)
		response
			.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
			.end(html)
	} catch (error) {
		vite.ssrFixStacktrace(error)
		console.error(error)
		response.writeHead(500).end(String(error))
	}
})
server.listen(Number(process.env.GLAZE_SSR_PORT ?? 5198), 'localhost')
for (const signal of ['SIGINT', 'SIGTERM']) {
	process.on(signal, async () => {
		server.close()
		await vite.close()
		process.exit(0)
	})
}
