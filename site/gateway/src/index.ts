import { pageCacheRequest } from './key'

/** A service binding, with Workers Caching's per-call options. */
type Service = {
	fetch(
		request: Request,
		init?: RequestInit & { cf?: { cacheKey?: string } },
	): Promise<Response>
}

type Env = {
	/** The site Worker's cached `Pages` entrypoint. */
	PAGES: Service
	/** The site Worker's default export: renders directly, never cached. */
	SITE: Service
	/**
	 * The live `glaze-explorer` version ID, passed at deploy time via
	 * `--var SITE_VERSION:<id>` (scripts/site-gateway.ts). Prefixes `cf.cacheKey`
	 * and is checked by `Pages` before caching. When absent,
	 * requests fail closed and bypass the cache.
	 */
	SITE_VERSION?: string
}

/**
 * The gateway in front of the site's pages (docs/site.md#edge-cache): on the
 * page routes only, it keys a read and asks the site's `Pages` through the
 * site's cache, so a hit never runs the site Worker. It imports nothing from
 * the site: `bun scripts/site-gateway.ts check` fails the build if it does.
 */
export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		if (request.method !== 'GET' && request.method !== 'HEAD')
			return env.SITE.fetch(request)
		const siteVersion = env.SITE_VERSION?.trim()
		const page = pageCacheRequest(request, siteVersion)
		const response = await env.PAGES.fetch(
			page.request,
			siteVersion ? { cf: { cacheKey: page.key } } : { cache: 'no-store' },
		)
		if (response.status !== 200) return response
		// The edge keeps the page; a browser asks again, since a page follows
		// the settings cookie and a deploy replaces it. An HTML page is the
		// visitor's theme: no shared cache downstream may keep it.
		const headers = new Headers(response.headers)
		const html = page.format === 'html'
		headers.set('cache-control', html ? 'private, no-cache' : 'no-cache')
		// A Markdown answer already varies on Accept (middleware).
		if (html) headers.append('vary', 'Accept, Cookie')
		// Which Worker answered: site-check asserts the routes put this one in
		// front of every page.
		headers.set('x-glaze-gateway', '1')
		return new Response(response.body, {
			status: response.status,
			statusText: response.statusText,
			headers,
		})
	},
}
