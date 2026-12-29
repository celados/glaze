import {
	WorkerEntrypoint,
	type WorkerVersionMetadata,
} from 'cloudflare:workers'

import { SITE_VERSION_HEADER } from '../gateway/src/key'
import { pageCacheControl } from './cache-guard'

type WorkerEnv = {
	CF_VERSION_METADATA?: WorkerVersionMetadata
}

/**
 * Solid's handler and every page, loaded on the first render, not at
 * startup.
 */
const render = async (request: Request) =>
	(await import('virtual:solid-ssr-handler')).handleRequest(request)

/**
 * Renders a page or a Markdown twin for the gateway (site/gateway/), which
 * calls it over a service binding with the version-prefixed cache key and
 * `SITE_VERSION_HEADER`. Only this entrypoint is cached (wrangler.jsonc
 * `exports.Pages`, Workers Caching): a hit never runs it, nor this Worker. A
 * 200 stays at the edge for EDGE_CACHE_CONTROL only when the expected version
 * matches this Worker's live `CF_VERSION_METADATA.id`;
 * anything else (a 404, an error, a redirect, a missing header, or a version
 * mismatch during deploy propagation) is `no-store`.
 */
export class Pages extends WorkerEntrypoint<WorkerEnv> {
	async fetch(request: Request): Promise<Response> {
		const response = await render(request)
		const headers = new Headers(response.headers)
		headers.set(
			'cache-control',
			pageCacheControl(
				response.status,
				request.headers.get(SITE_VERSION_HEADER),
				this.env.CF_VERSION_METADATA?.id,
			),
		)
		return new Response(response.body, {
			status: response.status,
			statusText: response.statusText,
			headers,
		})
	}
}

/**
 * What reaches this Worker outside the gateway's routes, after the static
 * assets: the old Storybook URLs, the 404, `/` with a query string, a method
 * other than GET and HEAD from the gateway, and every request in dev and
 * preview. Rendered directly, never cached.
 */
export default {
	fetch: render,
}
