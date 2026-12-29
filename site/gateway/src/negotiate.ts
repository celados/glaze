/**
 * Which format a request is answered in: a page's HTML, or Markdown (the
 * `.md` twins, `/llms.txt`, and a page's URL asked for with
 * `Accept: text/markdown`). The middleware serves by it and the edge cache
 * keys on it (key.ts), so both read this one module.
 */

/** `/docs.md`, `/docs/<slug>.md`: a page's Markdown twin by its own URL. */
const TWIN = /^\/docs(?:\/([a-z0-9/-]+))?\.md$/
/** `/docs`, `/docs/<slug>`: a page, Markdown to a request that prefers it. */
const PAGE = /^\/docs(?:\/([a-z0-9/-]+?))?\/?$/

/**
 * Whether the request prefers Markdown to HTML (`Accept: text/markdown`, as agents
 * and `ctx read` send): the media type's q against text/html's, `*\/*` filling in
 * for an unlisted one. A browser lists text/html first and never gets here.
 */
function prefersMarkdown(accept: string | null): boolean {
	if (!accept) return false
	const q = new Map<string, number>()
	for (const part of accept.split(',')) {
		const [type, ...params] = part.trim().toLowerCase().split(';')
		const weight = params.map((p) => p.trim()).find((p) => p.startsWith('q='))
		q.set(type!, weight ? Number(weight.slice(2)) || 0 : 1)
	}
	const of = (type: string) =>
		q.get(type) ?? q.get('text/*') ?? q.get('*/*') ?? 0
	const md = Math.max(of('text/markdown'), q.get('text/x-markdown') ?? 0)
	return md > 0 && md > of('text/html')
}

/**
 * The slug whose Markdown twin the request asks for (`''` for the
 * introduction), by the twin's own URL or by the page's URL with a Markdown
 * `Accept`; undefined when it asks for HTML.
 */
export function markdownTwin(
	url: URL,
	accept: string | null,
): string | undefined {
	const match =
		TWIN.exec(url.pathname) ??
		(prefersMarkdown(accept) ? PAGE.exec(url.pathname) : null)
	return match ? (match[1] ?? '') : undefined
}

/** The format the response comes in. */
export function responseFormat(
	url: URL,
	accept: string | null,
): 'markdown' | 'html' {
	return url.pathname === '/llms.txt' || markdownTwin(url, accept) !== undefined
		? 'markdown'
		: 'html'
}
