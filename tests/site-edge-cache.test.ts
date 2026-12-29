/// <reference path="../site/src/worker-env.d.ts" />
/// <reference types="@solidjs/vite-plugin/virtual-modules" />
import assert from 'node:assert/strict'
import { describe, it, vi } from 'vitest'

let mockRenderStatus = 200
let mockRenderBody = '<html>ok</html>'

vi.mock('cloudflare:workers', () => ({
	WorkerEntrypoint: class WorkerEntrypoint<Env = unknown> {
		protected ctx: unknown
		protected env: Env
		constructor(ctx: unknown, env: Env) {
			this.ctx = ctx
			this.env = env
		}
	},
}))

vi.mock('virtual:solid-ssr-handler', () => ({
	handleRequest: async () =>
		new Response(mockRenderBody, {
			status: mockRenderStatus,
			headers: { 'content-type': 'text/html; charset=utf-8' },
		}),
}))

import { parseUploadedVersionId } from '../scripts/site-deploy'
import { gatewayTag } from '../scripts/site-gateway'
import gateway from '../site/gateway/src/index'
import { pageCacheRequest, SITE_VERSION_HEADER } from '../site/gateway/src/key'
import { EDGE_CACHE_CONTROL, pageCacheControl } from '../site/src/cache-guard'

const { Pages } = await import('../site/src/worker')

describe('pageCacheRequest', () => {
	it('prefixes cf.cacheKey and sets x-glaze-expect-version when siteVersion is provided', () => {
		const req = new Request('https://ui.celados.com/sink?foo=1', {
			headers: {
				accept: 'text/html',
				cookie: 'glaze-site=mode%3Ddark; other=ignored',
				'x-custom': 'dropped',
			},
		})
		const page = pageCacheRequest(req, 'ver-new')
		assert.equal(page.format, 'html')
		assert.ok(page.key.startsWith('ver-new/https://ui.celados.com/html/'))
		assert.ok(page.key.endsWith('/sink?foo=1'))
		assert.equal(page.request.headers.get(SITE_VERSION_HEADER), 'ver-new')
		assert.equal(page.request.headers.get('accept'), 'text/html')
		assert.match(page.request.headers.get('cookie') ?? '', /^glaze-site=/)
		assert.equal(page.request.headers.get('x-custom'), null)
	})

	it('includes version prefix and header on markdown requests too', () => {
		const req = new Request('https://ui.celados.com/docs/button', {
			headers: { accept: 'text/markdown, text/html;q=0.5' },
		})
		const page = pageCacheRequest(req, 'ver-new')
		assert.equal(page.format, 'markdown')
		assert.equal(
			page.key,
			'ver-new/https://ui.celados.com/markdown/-/docs/button',
		)
		assert.equal(page.request.headers.get(SITE_VERSION_HEADER), 'ver-new')
		assert.equal(page.request.headers.get('accept'), 'text/markdown')
		assert.equal(page.request.headers.get('cookie'), null)
	})

	it('omits prefix and expected-version header when siteVersion is absent or blank', () => {
		const req = new Request('https://ui.celados.com/sink')
		for (const missing of [undefined, '', '   ']) {
			const page = pageCacheRequest(req, missing)
			assert.ok(page.key.startsWith('https://ui.celados.com/html/'))
			assert.equal(page.request.headers.get(SITE_VERSION_HEADER), null)
		}
	})
})

describe('pageCacheControl', () => {
	it('caches only 200 responses whose expected version matches the live version', () => {
		assert.equal(
			pageCacheControl(200, 'ver-new', 'ver-new'),
			EDGE_CACHE_CONTROL,
		)
	})

	it('fails closed to no-store on version mismatch in either direction', () => {
		assert.equal(pageCacheControl(200, 'ver-new', 'ver-old'), 'no-store')
		assert.equal(pageCacheControl(200, 'ver-old', 'ver-new'), 'no-store')
	})

	it('fails closed to no-store when expected header or runtime version is missing', () => {
		assert.equal(pageCacheControl(200, null, 'ver-new'), 'no-store')
		assert.equal(pageCacheControl(200, '', 'ver-new'), 'no-store')
		assert.equal(pageCacheControl(200, '   ', 'ver-new'), 'no-store')
		assert.equal(pageCacheControl(200, 'ver-new', undefined), 'no-store')
		assert.equal(pageCacheControl(200, 'ver-new', ''), 'no-store')
		assert.equal(pageCacheControl(200, null, undefined), 'no-store')
	})

	it('never caches non-200 responses even when versions match', () => {
		for (const status of [301, 302, 404, 500]) {
			assert.equal(pageCacheControl(status, 'ver-new', 'ver-new'), 'no-store')
		}
	})
})

describe('Pages.fetch wiring (site/src/worker.ts)', () => {
	const makePages = (versionId?: string) =>
		new Pages(
			{ waitUntil() {} },
			versionId === undefined
				? {}
				: {
						CF_VERSION_METADATA: {
							id: versionId,
							tag: '',
							timestamp: '2026-12-10T00:00:00Z',
						},
					},
		)

	it('wires x-glaze-expect-version and CF_VERSION_METADATA.id into Cache-Control on 200', async () => {
		mockRenderStatus = 200
		mockRenderBody = '<html>ver-live</html>'
		const pages = makePages('ver-live')

		const matched = await pages.fetch(
			new Request('https://ui.celados.com/sink', {
				headers: { [SITE_VERSION_HEADER]: 'ver-live' },
			}),
		)
		assert.equal(matched.status, 200)
		assert.equal(matched.headers.get('cache-control'), EDGE_CACHE_CONTROL)
		assert.equal(await matched.text(), '<html>ver-live</html>')

		const mismatched = await pages.fetch(
			new Request('https://ui.celados.com/sink', {
				headers: { [SITE_VERSION_HEADER]: 'ver-other' },
			}),
		)
		assert.equal(mismatched.headers.get('cache-control'), 'no-store')

		const missingHeader = await pages.fetch(
			new Request('https://ui.celados.com/sink'),
		)
		assert.equal(missingHeader.headers.get('cache-control'), 'no-store')
	})

	it('fails closed to no-store when CF_VERSION_METADATA is absent or response is non-200', async () => {
		mockRenderStatus = 200
		const noMeta = await makePages(undefined).fetch(
			new Request('https://ui.celados.com/sink', {
				headers: { [SITE_VERSION_HEADER]: 'ver-live' },
			}),
		)
		assert.equal(noMeta.headers.get('cache-control'), 'no-store')

		mockRenderStatus = 404
		const notFound = await makePages('ver-live').fetch(
			new Request('https://ui.celados.com/missing', {
				headers: { [SITE_VERSION_HEADER]: 'ver-live' },
			}),
		)
		assert.equal(notFound.status, 404)
		assert.equal(notFound.headers.get('cache-control'), 'no-store')
	})
})

describe('gateway fetch and upload -> gateway -> promote cache-slot model', () => {
	it('forwards versioned cacheKey and header when SITE_VERSION is set', async () => {
		let seenReq: Request | undefined
		let seenInit: (RequestInit & { cf?: { cacheKey?: string } }) | undefined
		const res = await gateway.fetch(
			new Request('https://ui.celados.com/sink'),
			{
				SITE_VERSION: 'ver-new',
				PAGES: {
					async fetch(request, init) {
						seenReq = request
						seenInit = init
						return new Response('<html>ok</html>', {
							status: 200,
							headers: { 'content-type': 'text/html' },
						})
					},
				},
				SITE: {
					async fetch() {
						throw new Error('SITE should not be called for GET')
					},
				},
			},
		)
		assert.equal(res.status, 200)
		assert.equal(res.headers.get('x-glaze-gateway'), '1')
		assert.equal(res.headers.get('cache-control'), 'private, no-cache')
		assert.equal(seenReq?.headers.get(SITE_VERSION_HEADER), 'ver-new')
		assert.ok(
			seenInit?.cf?.cacheKey?.startsWith('ver-new/https://ui.celados.com/'),
		)
	})

	it('fails closed with cache: no-store when SITE_VERSION is missing', async () => {
		let seenReq: Request | undefined
		let seenInit: (RequestInit & { cf?: { cacheKey?: string } }) | undefined
		await gateway.fetch(new Request('https://ui.celados.com/sink'), {
			PAGES: {
				async fetch(request, init) {
					seenReq = request
					seenInit = init
					return new Response('<html>ok</html>', { status: 200 })
				},
			},
			SITE: {
				async fetch() {
					throw new Error('SITE should not be called for GET')
				},
			},
		})
		assert.equal(seenReq?.headers.get(SITE_VERSION_HEADER), null)
		assert.equal(seenInit?.cache, 'no-store')
		assert.equal(seenInit?.cf, undefined)
	})

	it('never poisons any slot readable by G_old or G_new under upload -> gateway -> promote', () => {
		// Cloudflare Workers Caching stores entries under (cacheLayerCalleeVer, cf.cacheKey).
		// A slot is poisoned when its stored HTML comes from a different Worker version than
		// the cacheLayerCalleeVer (which determines which static assets are live once converged).
		const req = new Request('https://ui.celados.com/sink')
		const slotKey = (cacheLayerVer: string, cfKey: string) =>
			`${cacheLayerVer}::${cfKey}`
		const readSlot = (cacheLayerVer: string, gatewayVer: string) =>
			slotKey(cacheLayerVer, pageCacheRequest(req, gatewayVer).key)

		const store = new Map<string, string>() // slotKey -> producing calleeVer
		const simulate = (
			cacheLayerVer: 'V_old' | 'V_new',
			gatewayVer: 'V_old' | 'V_new',
			calleeVer: 'V_old' | 'V_new',
		) => {
			const forwarded = pageCacheRequest(req, gatewayVer)
			const cc = pageCacheControl(
				200,
				forwarded.request.headers.get(SITE_VERSION_HEADER),
				calleeVer,
			)
			if (cc !== 'no-store')
				store.set(slotKey(cacheLayerVer, forwarded.key), calleeVer)
		}

		// Phase 1 (after `versions upload V_new`, during/after `gateway deploy V_new`, BEFORE promote):
		// V_new is at 0% traffic, so both cacheLayer and callee are strictly V_old.
		for (const gatewayVer of ['V_old', 'V_new'] as const) {
			simulate('V_old', gatewayVer, 'V_old')
		}
		// G_old only reads (V_old, V_old/...) which holds V_old HTML (matches V_old assets).
		assert.equal(store.get(readSlot('V_old', 'V_old')), 'V_old')
		// G_new gets no-store against V_old, so neither (V_old, V_new/...) nor (V_new, V_new/...) is filled.
		assert.equal(store.get(readSlot('V_old', 'V_new')), undefined)
		assert.equal(store.get(readSlot('V_new', 'V_new')), undefined)

		// Phase 2 (after `versions deploy V_new@100%`):
		// G_new is already live before V_new is promoted; cacheLayer and callee independently
		// transition from V_old to V_new across POPs/isolates.
		for (const cacheLayerVer of ['V_old', 'V_new'] as const) {
			for (const calleeVer of ['V_old', 'V_new'] as const) {
				simulate(cacheLayerVer, 'V_new', calleeVer)
			}
		}
		// Neither G_new's new slot nor G_old's slot under V_new is poisoned with V_old HTML.
		assert.equal(store.get(readSlot('V_new', 'V_new')), 'V_new')
		assert.equal(store.get(readSlot('V_old', 'V_new')), 'V_new')
		assert.equal(store.get(readSlot('V_new', 'V_old')), undefined)
	})

	it('catches the site-first gap: G_old reading (V_new, V_old/...) would be poisoned if V_new promoted before gateway', () => {
		// Regression witness: if V_new is promoted while G_old is still live (e.g. site deployed
		// first and gateway deploy failed), (cacheLayer=V_new, gateway=V_old, callee=V_old) passes
		// expected===actual and stores V_old HTML into (V_new, V_old/...) — the exact slot G_old
		// keeps reading while V_new serves assets. This proves why upload -> gateway -> promote is required.
		const req = new Request('https://ui.celados.com/sink')
		const forwarded = pageCacheRequest(req, 'V_old')
		const cc = pageCacheControl(
			200,
			forwarded.request.headers.get(SITE_VERSION_HEADER),
			'V_old',
		)
		assert.equal(cc, EDGE_CACHE_CONTROL)
		const poisonedSlot = `V_new::${forwarded.key}`
		const gOldReadSlot = `V_new::${pageCacheRequest(req, 'V_old').key}`
		assert.equal(poisonedSlot, gOldReadSlot)
	})
})

describe('parseUploadedVersionId', () => {
	it('reads version_id from Wrangler ND-JSON output for glaze-explorer', () => {
		const ndjson = [
			JSON.stringify({ type: 'wrangler-session', version: 1 }),
			JSON.stringify({
				type: 'version-upload',
				version: 1,
				worker_name: 'glaze-explorer',
				version_id: '690fc6d8-58f3-4b3f-a785-0f01abf5410e',
			}),
		].join('\n')
		assert.equal(
			parseUploadedVersionId(ndjson),
			'690fc6d8-58f3-4b3f-a785-0f01abf5410e',
		)
	})

	it('throws when no matching version-upload record or version_id exists', () => {
		assert.throws(() => parseUploadedVersionId(''), /no version-upload record/)
		assert.throws(
			() =>
				parseUploadedVersionId(
					JSON.stringify({
						type: 'version-upload',
						worker_name: 'glaze-explorer',
						version_id: null,
					}),
				),
			/no version-upload record/,
		)
		assert.throws(
			() =>
				parseUploadedVersionId(
					JSON.stringify({
						type: 'version-upload',
						worker_name: 'other-worker',
						version_id: '11111111-1111-1111-1111-111111111111',
					}),
				),
			/no version-upload record/,
		)
		assert.throws(() => parseUploadedVersionId('{not json'), /invalid JSON/)
	})
})

describe('gatewayTag', () => {
	const files = [
		['src/index.ts', 'export default {}'],
		['wrangler.jsonc', '{"name":"glaze-site-gateway"}'],
	] as const

	it('stays identical when files and siteVersion are unchanged (regardless of entry order)', () => {
		const a = gatewayTag(files, 'ver-1')
		const b = gatewayTag([...files].reverse(), 'ver-1')
		assert.equal(a, b)
		assert.equal(a.length, 16)
	})

	it('changes when siteVersion changes or any input file changes', () => {
		const v1 = gatewayTag(files, 'ver-1')
		const v2 = gatewayTag(files, 'ver-2')
		const noVer = gatewayTag(files)
		const edited = gatewayTag(
			[
				['src/index.ts', 'export default { fetch() {} }'],
				['wrangler.jsonc', '{"name":"glaze-site-gateway"}'],
			],
			'ver-1',
		)
		assert.notEqual(v1, v2)
		assert.notEqual(v1, noVer)
		assert.notEqual(v1, edited)
	})
})
