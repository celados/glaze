/**
 * How long the edge keeps a page (docs/site.md#edge-cache). A response only
 * receives this header when the gateway's expected site version matches this
 * Worker's live `CF_VERSION_METADATA.id`.
 */
export const EDGE_CACHE_CONTROL =
	'public, max-age=86400, stale-while-revalidate=604800'

/**
 * Edge `Cache-Control` for a `Pages` response. Fail-closed: only a 200 whose
 * expected version matches the running Worker version may enter the cache.
 * A missing expected header (any request not fronted by the version-aware
 * gateway), missing runtime version metadata (dev/preview), or mismatch
 * (a lagging isolate answering a newer gateway's cache miss) answers
 * `no-store`.
 */
export function pageCacheControl(
	status: number,
	expectedVersion: string | null,
	actualVersion: string | undefined,
): string {
	if (status !== 200) return 'no-store'
	const expected = expectedVersion?.trim()
	const actual = actualVersion?.trim()
	if (!expected || !actual) return 'no-store'
	return expected === actual ? EDGE_CACHE_CONTROL : 'no-store'
}
