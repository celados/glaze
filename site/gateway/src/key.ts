import { responseFormat } from './negotiate'
import { parseSettings, settingsCookieHeader, settingsKey } from './settings'

/**
 * Header carrying the site Worker version ID the gateway prefixed into
 * `cf.cacheKey`. `Pages` (site/src/worker.ts) compares it against its own live
 * `CF_VERSION_METADATA.id` and responds `no-store` on any mismatch or absence,
 * preventing a lagging isolate from poisoning a newer version's cache slot
 *.
 */
export const SITE_VERSION_HEADER = 'x-glaze-expect-version'

/**
 * What the cached `Pages` entrypoint renders and the key it is cached under
 * (docs/site.md#edge-cache): the site Worker version (when supplied, prefixed
 * onto the key and echoed in `SITE_VERSION_HEADER`), the origin (`llms.txt`
 * and the redirects write it into the response, and `http://` is not
 * redirected), the format (HTML or Markdown, negotiated here, never the raw
 * `Accept`), the visitor's settings in their canonical form (HTML only:
 * Markdown carries no theme), then the path and query. The request it forwards
 * carries only what the key names: an `Accept` for that format, `Cookie` with
 * the canonical settings (HTML only), and `SITE_VERSION_HEADER` when known. No
 * other header reaches the render, so a page can depend on nothing the key
 * leaves out.
 */
export function pageCacheRequest(
	request: Request,
	siteVersion?: string,
): {
	request: Request
	key: string
	format: 'html' | 'markdown'
} {
	const url = new URL(request.url)
	const format = responseFormat(url, request.headers.get('accept'))
	const headers = new Headers()
	let variant = '-'
	if (format === 'html') {
		const settings = parseSettings(request.headers.get('cookie'))
		variant = settingsKey(settings)
		headers.set('cookie', settingsCookieHeader(settings))
		headers.set('accept', 'text/html')
	} else headers.set('accept', 'text/markdown')
	const version = siteVersion?.trim()
	if (version) headers.set(SITE_VERSION_HEADER, version)
	const baseKey = `${url.origin}/${format}/${variant}${url.pathname}${url.search}`
	return {
		request: new Request(request, { headers }),
		key: version ? `${version}/${baseKey}` : baseKey,
		format,
	}
}
