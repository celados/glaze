// Drives one page on one side: load and settle, screenshot, invariants,
// target discovery, then the interactions (popups, hover rows, tabs) with the
// motion each one shows. Each page gets a fresh browser context.

import { install } from './page-probe.mjs'

const INIT = `(${install.toString()})()`
const DIAGNOSTIC = /^\[([A-Z][A-Z_]{6,})\]/

/** Strip what changes between runs and builds from a console message. */
const normalize = (text) =>
	text
		.split('\n')[0]
		.replace(/https?:\/\/[^\s)]+/g, '<url>')
		.replace(/\d+/g, '#')
		.slice(0, 240)

/**
 * @typedef {{ name: string; width: number; height: number; mobile?: boolean }} Viewport
 * @typedef {{
 * 	caps: { popups: number; tabs: number; hoverLists: number }
 * 	openMs: number
 * 	settleMs: number
 * 	pageReady?: (page: import('@playwright/test').Page, info: { side: string }) => Promise<void>
 * 	storageState?: Record<string, any>
 * 	locale?: string
 * 	side: 'before' | 'after'
 * 	base: string
 * 	nested: number
 * }} CaptureOptions
 *
 * @typedef {{
 * 	name: string
 * 	steps: (page: import('@playwright/test').Page, info: { side: string; base: string }) => Promise<void>
 * }} Flow
 */

/** Browser context options both sides share: viewport, locale, color scheme. */
export const contextOptions = (viewport, options) => ({
	viewport: { width: viewport.width, height: viewport.height },
	deviceScaleFactor: 1,
	isMobile: !!viewport.mobile,
	hasTouch: !!viewport.mobile,
	colorScheme: 'light',
	...(options.locale
		? {
				locale: options.locale,
				extraHTTPHeaders: { 'Accept-Language': options.locale },
			}
		: {}),
	storageState: options.storageState,
})

/** A failed request, without the origin (the sides run on different ports). */
const requestLine = (response) => {
	const url = new URL(response.url())
	return `${response.status()} ${response.request().method()} ${url.pathname}${url.search}`.slice(
		0,
		240,
	)
}

/**
 * Open `url` in a fresh context and capture the settled page.
 *
 * @param {import('@playwright/test').Browser} browser
 * @param {string} url
 * @param {Viewport} viewport
 * @param {CaptureOptions} options
 * @param {string} shotBase file path prefix for screenshots
 */
export async function openSide(
	browser,
	url,
	viewport,
	options,
	shotBase,
	flow,
) {
	const context = await browser.newContext(contextOptions(viewport, options))
	await context.addInitScript({ content: INIT })
	const page = await context.newPage()
	const log = {
		consoleErrors: [],
		pageErrors: [],
		diagnostics: [],
		httpErrors: [],
	}
	page.on('console', (message) => {
		const text = message.text()
		const code = DIAGNOSTIC.exec(text)?.[1]
		if (code && !/deeper evidence/.test(text))
			log.diagnostics.push(normalize(text))
		// A failed request is reported with its URL from the response below.
		else if (
			message.type() === 'error' &&
			!/^Failed to load resource/.test(text)
		)
			log.consoleErrors.push(normalize(text))
	})
	page.on('response', (response) => {
		if (response.status() >= 400) log.httpErrors.push(requestLine(response))
	})
	page.on('pageerror', (error) => log.pageErrors.push(normalize(String(error))))
	const side = { context, page, url, flow, viewport, log, options, shots: {} }
	await load(side)
	side.overflow = await measureOverflow(page, 'on load')
	side.shots.page = `${shotBase}.png`
	await page.screenshot({ path: side.shots.page })
	side.shots.pageJpg = `${shotBase}.jpg`
	await page.screenshot({ path: side.shots.pageJpg, type: 'jpeg', quality: 70 })
	side.invariants = await page.evaluate(() => window.__cmp.invariants())
	side.text = await page.evaluate(() => document.body.innerText.slice(0, 4000))
	side.targets = await page.evaluate(
		(caps) => window.__cmp.discover(caps),
		options.caps,
	)
	return side
}

/** The page's horizontal overflow now, tagged with when it was measured. */
export async function measureOverflow(page, at) {
	const size = page.viewportSize()
	const found = await page
		.evaluate((d) => window.__cmp.overflow(d.width, d.height), {
			width: size?.width,
			height: size?.height,
		})
		.catch(() => null)
	return found ? { ...found, at } : null
}

/** Keep the wider of two overflow measurements. */
export const widerOverflow = (a, b) =>
	!a ? b : !b ? a : b.width > a.width ? b : a

async function load(side) {
	const { page, options, log } = side
	if (side.flow) {
		// A flow reaches its state by script; its end URL is the page's.
		await side.flow.steps(page, { side: options.side, base: options.base })
		side.url = page.url()
	} else await page.goto(side.url, { waitUntil: 'load', timeout: 30_000 })
	await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {})
	if (options.pageReady)
		await options
			.pageReady(page, { side: options.side })
			.catch((error) =>
				log.pageErrors.push(normalize(String(error.message ?? error))),
			)
	await page.evaluate(() => window.__cmp.settle(2000)).catch(() => {})
	await page.waitForTimeout(options.settleMs)
}

async function moveAway(page, viewport) {
	await page.mouse.move(viewport.width - 2, viewport.height - 2)
}

const center = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 })

/**
 * Run one matched target on a side. Returns the measurement; never throws.
 *
 * @param {any} side
 * @param {any} target a target from discovery on this side
 * @param {string} shotBase
 */
export async function runTarget(side, target, shotBase) {
	const { page, viewport, options } = side
	const wait = (ms) => page.waitForTimeout(ms)
	const arm = (mode, id, durationMs) =>
		page.evaluate((a) => window.__cmp.arm(a), { mode, id, durationMs })
	const locator = page.locator(`[data-cmp-id~="${target.id}"]`).first()
	try {
		await moveAway(page, viewport)
		if (target.kind === 'popup') {
			// A trigger that starts expanded (a story or route that opens it) is
			// closed first, so the measurement is of opening.
			let startedOpen = false
			if ((await locator.getAttribute('aria-expanded')) === 'true') {
				startedOpen = true
				await locator.focus().catch(() => {})
				await page.keyboard.press('Escape')
				await wait(options.openMs + 100)
				if ((await locator.getAttribute('aria-expanded')) === 'true') {
					await locator.click({ timeout: 2000 })
					await wait(options.openMs + 100)
				}
				await moveAway(page, viewport)
			}
			let open = null
			if (target.nav) {
				await arm('open', target.id, options.openMs)
				await locator.hover({ timeout: 2000 })
				await wait(options.openMs + 50)
				open = await page.evaluate(() => window.__cmp.readOpen())
			}
			if (!open?.found) {
				await arm('open', target.id, options.openMs)
				await locator.click({ timeout: 2000 })
				await wait(options.openMs + 50)
				open = await page.evaluate(() => window.__cmp.readOpen())
			}
			if (!open?.found && target.role === 'combobox') {
				await arm('open', target.id, options.openMs)
				await page.keyboard.press('ArrowDown')
				await wait(options.openMs + 50)
				open = await page.evaluate(() => window.__cmp.readOpen())
			}
			let close = null
			if (open?.found) {
				open.shot = `${shotBase}-open.jpg`
				await page.screenshot({ path: open.shot, type: 'jpeg', quality: 70 })
				// Rows inside the popup (a select's options, a menu's items): hover two.
				const list = viewport.mobile
					? null
					: await page.evaluate(() => window.__cmp.popupRows())
				if (list) {
					const rows = []
					for (const row of list.rows) {
						await arm('region', '@popup', options.openMs - 50)
						const point = center(row)
						await page.mouse.move(point.x, point.y, { steps: 2 })
						await wait(options.openMs)
						rows.push(await page.evaluate(() => window.__cmp.readRegion()))
					}
					const shot = `${shotBase}-rows.jpg`
					await page.screenshot({ path: shot, type: 'jpeg', quality: 70 })
					open.rows = {
						role: list.role,
						shot,
						highlight: rows.some((r) => r?.highlight),
						animated: rows.some((r) => r?.animated),
						glide: !!rows[1]?.moved,
						rows,
					}
				}
				// Items that open a popup themselves, found while this one is open.
				const nestedItems =
					!target.nested && options.nested > 0
						? await page.evaluate(
								(cap) => window.__cmp.nestedTriggers(cap),
								options.nested,
							)
						: []
				await arm('close', target.id, options.openMs)
				if (open.disclosure)
					await locator.click({ timeout: 2000 }).catch(() => {})
				else await page.keyboard.press('Escape')
				await wait(options.openMs + 50)
				close = await page.evaluate(() => window.__cmp.readClose())
				if (nestedItems.length)
					open.nested = await runNested(
						side,
						target,
						locator,
						shotBase,
						nestedItems,
					)
			}
			return { kind: 'popup', startedOpen, open, close }
		}
		if (target.kind === 'hover') {
			if (viewport.mobile) return { kind: 'hover', skipped: 'touch viewport' }
			const rows = []
			for (const row of target.rows) {
				await arm('region', target.id, options.openMs - 50)
				const point = center(row)
				await page.mouse.move(point.x, point.y, { steps: 2 })
				await wait(options.openMs)
				rows.push(await page.evaluate(() => window.__cmp.readRegion()))
			}
			const shot = `${shotBase}-hover.jpg`
			await page.screenshot({ path: shot, type: 'jpeg', quality: 70 })
			return {
				kind: 'hover',
				shot,
				rows,
				highlight: rows.some((r) => r?.highlight),
				animated: rows.some((r) => r?.animated),
				glide: !!rows[1]?.moved,
			}
		}
		if (target.kind === 'tabs') {
			await arm('region', target.id, options.openMs + 100)
			const tab = locator.getByRole('tab', {
				name: target.nextName,
				exact: true,
			})
			if ((await tab.count()) > 0) await tab.first().click({ timeout: 2000 })
			else {
				const point = center(target.nextTab)
				await page.mouse.click(point.x, point.y)
			}
			await wait(options.openMs + 150)
			const region = await page.evaluate(() => window.__cmp.readRegion())
			const shot = `${shotBase}-tabs.jpg`
			await page.screenshot({ path: shot, type: 'jpeg', quality: 70 })
			return { kind: 'tabs', shot, ...region }
		}
		return { kind: target.kind, skipped: 'unknown kind' }
	} catch (error) {
		return {
			kind: target.kind,
			error: String(error.message ?? error).split('\n')[0],
		}
	}
}

/**
 * One level of nesting, only when the popup had such items: reopen the popup a
 * target opened and run, in turn, its items that open a popup themselves (a submenu, a dialog), measured as
 * popups. Their parent is reopened before each, as an item that opens a
 * dialog usually closes its menu.
 */
async function runNested(side, target, locator, shotBase, items) {
	const { page, options } = side
	const reopen = async () => {
		if (await page.evaluate(() => window.__cmp.parentOpen()).catch(() => false))
			return true
		await page.keyboard.press('Escape').catch(() => {})
		await page.waitForTimeout(100)
		await moveAway(page, side.viewport)
		await page.evaluate((a) => window.__cmp.arm(a), {
			mode: 'open',
			id: target.id,
			durationMs: options.openMs,
		})
		await locator.click({ timeout: 2000 }).catch(() => {})
		await page.waitForTimeout(options.openMs + 50)
		return !!(await page.evaluate(() => window.__cmp.readOpen()))?.found
	}
	const out = []
	for (const [i, item] of items.entries()) {
		if (!(await reopen())) break
		// The reopened popup is a new element: mark its items again.
		const again = await page.evaluate(
			(cap) => window.__cmp.nestedTriggers(cap),
			options.nested,
		)
		if (again[i]?.name !== item.name) break
		const result = await runTarget(
			side,
			{ ...item, kind: 'popup', nested: true, id: item.id },
			`${shotBase}-n${i}`,
		)
		out.push({ ...item, result })
		await page.keyboard.press('Escape').catch(() => {})
		await page.waitForTimeout(100)
	}
	await page.keyboard.press('Escape').catch(() => {})
	return out
}

/** After a target: reload when the page left its URL or a popup stayed open. */
export async function restoreIfDirty(side) {
	const { page, url, options } = side
	let dirty = page.url() !== url
	if (!dirty)
		dirty = await page
			.evaluate(() => window.__cmp.anyOpenPopup())
			.catch(() => true)
	if (!dirty) return false
	await page.keyboard.press('Escape').catch(() => {})
	await load(side)
	await page.evaluate((caps) => window.__cmp.discover(caps), options.caps)
	return true
}

/**
 * Pair the targets of two sides: by kind + role + accessible name (in order of
 * occurrence), then what is left by order within a kind.
 */
export function matchTargets(before, after) {
	const pairs = []
	const key = (t) => `${t.kind}|${t.role}|${t.name}`
	const left = [...before]
	const right = [...after]
	for (let i = 0; i < left.length; i++) {
		const j = right.findIndex((t) => key(t) === key(left[i]))
		if (j >= 0) {
			pairs.push({ before: left[i], after: right[j], by: 'name' })
			left.splice(i--, 1)
			right.splice(j, 1)
		}
	}
	for (let i = 0; i < left.length; i++) {
		const j = right.findIndex((t) => t.kind === left[i].kind)
		if (j >= 0) {
			pairs.push({ before: left[i], after: right[j], by: 'order' })
			left.splice(i--, 1)
			right.splice(j, 1)
		}
	}
	const order = { popup: 0, hover: 1, tabs: 2 }
	pairs.sort((a, b) => order[a.before.kind] - order[b.before.kind])
	return { pairs, unmatchedBefore: left, unmatchedAfter: right }
}

/** A filesystem-safe slug. */
export const slug = (text) =>
	text
		.replace(/^https?:\/\/[^/]+/, '')
		.replace(/[^\w.-]+/g, '_')
		.replace(/^_+|_+$/g, '')
		.slice(0, 120) || 'root'
