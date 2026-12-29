// beUI lib/favicon.ts: conventional site favicon, with a local glyph fallback.
export function getFaviconUrl(value: string) {
	try {
		return new URL('/favicon.ico', value).toString()
	} catch {
		return null
	}
}
