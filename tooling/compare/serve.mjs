// A minimal static file server for a built site (a Storybook build, an app's
// `dist/`). In-process, so it stops with the run; no SPA fallback.
import { createReadStream, statSync } from 'node:fs'
import { createServer } from 'node:http'
import path from 'node:path'

const TYPES = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript',
	'.mjs': 'text/javascript',
	'.css': 'text/css',
	'.json': 'application/json',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.webp': 'image/webp',
	'.woff2': 'font/woff2',
	'.woff': 'font/woff',
	'.ttf': 'font/ttf',
	'.ico': 'image/x-icon',
	'.wasm': 'application/wasm',
	'.map': 'application/json',
}

/**
 * Serve `root` on a free loopback port.
 *
 * @param {string} root
 * @returns {Promise<{ url: string; close: () => Promise<void> }>}
 */
export function serveStatic(root) {
	const base = path.resolve(root)
	const server = createServer((request, response) => {
		const pathname = decodeURIComponent(
			new URL(request.url ?? '/', 'http://x').pathname,
		)
		let file = path.join(base, pathname)
		if (!file.startsWith(base)) {
			response.writeHead(403).end()
			return
		}
		try {
			if (statSync(file).isDirectory()) file = path.join(file, 'index.html')
			const size = statSync(file).size
			response.writeHead(200, {
				'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream',
				'content-length': size,
			})
			createReadStream(file).pipe(response)
		} catch {
			response.writeHead(404).end()
		}
	})
	return new Promise((resolve) => {
		server.listen(0, '127.0.0.1', () => {
			const { port } = /** @type {import('node:net').AddressInfo} */ (
				server.address()
			)
			resolve({
				url: `http://127.0.0.1:${port}`,
				close: () =>
					new Promise((done) => {
						server.closeAllConnections()
						server.close(() => done())
					}),
			})
		})
	})
}
