// The reference side of the site design oracle: Fluid Functionalism's site, loaded politely.
// FF is a third-party site behind Vercel's firewall, which denies an address that loads it
// in bursts (HTTP 403, `x-vercel-mitigated: deny`). So the reference is captured once per
// scenario × viewport × theme and kept in a cache (`.scratch/site-oracle-ff/`) that later runs
// reuse while it is fresh; loads go through one persistent browser profile (its HTTP cache
// keeps FF's assets), are spaced out, skip FF's analytics, and back off when refused.
import { chromium, type BrowserContext } from '@playwright/test'
import { createHash } from 'node:crypto'
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	rmSync,
	writeFileSync,
} from 'node:fs'
import path from 'node:path'

import type { Pair, Scenario, Theme } from '../../site/oracle/types'

import { Blocked, capture, type Capture, type Side } from './capture'

interface ReferenceOptions {
	base: string
	/** Holds the browser profile and the captures. */
	dir: string
	/** A cached capture older than this many days is taken again. */
	maxAgeDays: number
	/** Ignore the cache: capture every reference again. */
	refresh: boolean
	/** Least time between two loads of FF, ms. */
	intervalMs: number
	/** How long to wait after a refusal before trying again, ms, and how many times. */
	backoffMs: number
	retries: number
}

interface ReferenceCapture extends Capture {
	/** When the reference was taken (ISO), and whether it came from the cache. */
	capturedAt: string
	cached: boolean
}

// The capture code is part of the key: a change to what is measured retakes the reference.
const CODE = createHash('sha1')
	.update(readFileSync(new URL('./capture.ts', import.meta.url)))
	.digest('hex')

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export async function openReference(options: ReferenceOptions) {
	mkdirSync(options.dir, { recursive: true })
	let context: BrowserContext | undefined
	let last = 0
	const open = async () => {
		if (context) return context
		context = await chromium.launchPersistentContext(
			path.join(options.dir, 'profile'),
			{
				channel: 'chromium',
				deviceScaleFactor: 1,
			},
		)
		// FF's analytics and speed insights: requests the comparison does not need.
		await context.route(
			(url) =>
				url.hostname.endsWith('vercel-scripts.com') ||
				url.pathname.startsWith('/_vercel/'),
			(route) => route.abort(),
		)
		return context
	}
	const throttle = async () => {
		const wait = last + options.intervalMs - Date.now()
		if (wait > 0) await sleep(wait)
		last = Date.now()
	}

	async function live(
		side: Side,
		scenario: Scenario,
		pairs: Pair[],
		viewport: number,
		theme: Theme,
		dir: string,
	) {
		for (let attempt = 0; ; attempt++) {
			try {
				return await capture(
					await open(),
					{ ...side, throttle },
					scenario,
					pairs,
					viewport,
					theme,
					dir,
				)
			} catch (error) {
				if (!(error instanceof Blocked) || attempt >= options.retries)
					throw error
				console.warn(
					`${error.message}; waiting ${options.backoffMs / 1000}s (retry ${attempt + 1}/${options.retries})`,
				)
				await sleep(options.backoffMs)
			}
		}
	}

	return {
		/**
		 * The reference for one scenario at one viewport and theme, its files copied into
		 * `dir`. `cache: false` (the calibration's copies) always loads FF.
		 */
		async capture(
			side: Side,
			scenario: Scenario,
			pairs: Pair[],
			viewport: number,
			theme: Theme,
			dir: string,
			cache = true,
		): Promise<ReferenceCapture> {
			if (!cache) {
				const result = await live(side, scenario, pairs, viewport, theme, dir)
				return {
					...result,
					capturedAt: new Date().toISOString(),
					cached: false,
				}
			}
			const used = scenario.pairs.map((id) => {
				const pair = pairs.find((p) => p.id === id)!
				return { ...pair, sel: pair.sel[side.as] }
			})
			const key = createHash('sha1')
				.update(
					JSON.stringify({
						CODE,
						base: options.base,
						as: side.as,
						css: side.css,
						settings: side.settings,
						path: scenario.path[side.as],
						steps: scenario.steps?.[side.as],
						vars: scenario.vars,
						used,
						viewport,
						theme,
					}),
				)
				.digest('hex')
				.slice(0, 16)
			const entry = path.join(
				options.dir,
				'captures',
				`${scenario.id.replace(/:/g, '--')}-${viewport}-${theme}-${key}`,
			)
			mkdirSync(path.dirname(entry), { recursive: true })
			const meta = path.join(entry, 'capture.json')
			const relocate = (file: string, from: string, to: string) =>
				path.join(to, path.relative(from, file))
			if (!options.refresh && existsSync(meta)) {
				const stored = JSON.parse(
					readFileSync(meta, 'utf8'),
				) as ReferenceCapture
				const age = (Date.now() - Date.parse(stored.capturedAt)) / 86_400_000
				if (age <= options.maxAgeDays) {
					mkdirSync(dir, { recursive: true })
					for (const file of readdirSync(entry))
						if (file.endsWith('.png'))
							copyFileSync(path.join(entry, file), path.join(dir, file))
					const measures = Object.fromEntries(
						Object.entries(stored.measures).map(([id, m]) => [
							id,
							m.crop ? { ...m, crop: path.join(dir, m.crop) } : m,
						]),
					)
					return {
						...stored,
						screenshot: path.join(dir, stored.screenshot),
						measures,
						cached: true,
					}
				}
			}
			// A fresh capture replaces every older one of this scenario, viewport and theme.
			const prefix = path.basename(entry).slice(0, -key.length)
			for (const stale of readdirSync(path.dirname(entry)))
				if (
					stale.startsWith(prefix) &&
					stale.length === prefix.length + key.length
				)
					rmSync(path.join(path.dirname(entry), stale), {
						recursive: true,
						force: true,
					})
			mkdirSync(entry, { recursive: true })
			const result = await live(side, scenario, pairs, viewport, theme, entry)
			const capturedAt = new Date().toISOString()
			if (result.errors.length === 0)
				writeFileSync(
					meta,
					JSON.stringify({
						...result,
						capturedAt,
						screenshot: path.relative(entry, result.screenshot),
						measures: Object.fromEntries(
							Object.entries(result.measures).map(([id, m]) => [
								id,
								m.crop ? { ...m, crop: path.relative(entry, m.crop) } : m,
							]),
						),
					}),
				)
			mkdirSync(dir, { recursive: true })
			for (const file of readdirSync(entry))
				if (file.endsWith('.png'))
					copyFileSync(path.join(entry, file), path.join(dir, file))
			const measures = Object.fromEntries(
				Object.entries(result.measures).map(([id, m]) => [
					id,
					m.crop ? { ...m, crop: relocate(m.crop, entry, dir) } : m,
				]),
			)
			return {
				...result,
				screenshot: relocate(result.screenshot, entry, dir),
				measures,
				capturedAt,
				cached: false,
			}
		},
		async close() {
			await context?.close()
		},
	}
}
