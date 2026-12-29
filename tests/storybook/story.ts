import type { Locator, Page } from '@playwright/test'

import { expect } from '@playwright/test'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

type Values = Record<string, string | boolean>

/** Storybook's URL form of globals and args: `key:value;flag:!true`. */
const param = (values: Values) =>
	Object.entries(values)
		.map(([key, value]) =>
			typeof value === 'boolean' ? `${key}:!${value}` : `${key}:${value}`,
		)
		.join(';')

/**
 * The preview iframe URL of one story (rendered alone) with toolbar globals
 * (`theme`, `shape`, `size`, `brand`; light by default) and args.
 */
export function storyUrl(id: string, globals: Values = {}, args: Values = {}) {
	const query = [
		`id=${id}`,
		'viewMode=story',
		`globals=${param({ theme: 'light', ...globals })}`,
	]
	if (Object.keys(args).length) query.push(`args=${param(args)}`)
	return `/iframe.html?${query.join('&')}`
}

/**
 * Opens one story alone (Storybook's preview iframe) with toolbar globals, and
 * waits for the review stage to mount.
 */
export async function openStory(
	page: Page,
	id: string,
	globals: Values = {},
	args: Values = {},
) {
	await page.goto(storyUrl(id, globals, args))
	await expect(page.locator('[data-ready]')).toHaveCount(1)
}

/**
 * Asks the open preview to render another story in place (no reload), the way
 * Storybook's sidebar does: the current story's Solid owner is disposed, which
 * is how specs check unmount cleanup. In-page form for `page.evaluate`.
 */
export const switchStoryInPage = (id: string) => {
	const preview = (
		window as unknown as {
			__STORYBOOK_PREVIEW__: { channel: { emit: (...args: unknown[]) => void } }
		}
	).__STORYBOOK_PREVIEW__
	preview.channel.emit('setCurrentStory', { storyId: id, viewMode: 'story' })
}

/** {@link switchStoryInPage} from the test side. */
export async function switchStory(page: Page, id: string) {
	await page.evaluate(switchStoryInPage, id)
}

/**
 * Waits until `target` (and its subtree, including `::before`/`::after`) has
 * finished every finite document-timeline CSS transition and WAAPI animation,
 * and until its layout box and inline styles stay unchanged across two
 * consecutive animation frames (covering JS-driven springs that do not
 * register with WAAPI). Call this before capturing a computed style or
 * geometry into a variable for a later comparison.
 */
export async function settle(target: Locator) {
	await target.evaluate(async (node) => {
		const nextFrame = () =>
			new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
		const finiteRunning = () =>
			node.getAnimations({ subtree: true }).filter((animation) => {
				if (animation.timeline !== document.timeline) return false
				if (animation.playState !== 'running') return false
				const end = animation.effect?.getComputedTiming().endTime
				return typeof end === 'number' && Number.isFinite(end)
			})
		const snapshot = () => {
			const rect = node.getBoundingClientRect()
			const cssText =
				node instanceof HTMLElement || node instanceof SVGElement
					? node.style.cssText
					: ''
			return `${rect.x}|${rect.y}|${rect.width}|${rect.height}|${cssText}`
		}
		// Flush style on the element and its pseudo-elements so a state change
		// made right before `settle` starts its CSS transition before we check.
		void getComputedStyle(node).color
		void getComputedStyle(node, '::before').color
		void getComputedStyle(node, '::after').color
		void node.getBoundingClientRect()
		await nextFrame()
		for (;;) {
			const running = finiteRunning()
			if (running.length > 0) {
				await Promise.allSettled(running.map((animation) => animation.finished))
				await nextFrame()
				continue
			}
			const before = snapshot()
			await nextFrame()
			if (finiteRunning().length === 0 && snapshot() === before) return
		}
	})
}

/**
 * Waits until every finite document-timeline animation and transition on the
 * page has finished.
 */
export async function settleAll(page: Page) {
	await page.evaluate(async () => {
		const nextFrame = () =>
			new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
		const finiteRunning = () =>
			document.getAnimations().filter((animation) => {
				if (animation.timeline !== document.timeline) return false
				if (animation.playState !== 'running') return false
				const end = animation.effect?.getComputedTiming().endTime
				return typeof end === 'number' && Number.isFinite(end)
			})
		await nextFrame()
		for (;;) {
			const running = finiteRunning()
			if (running.length === 0) return
			await Promise.allSettled(running.map((animation) => animation.finished))
			await nextFrame()
		}
	})
}

/**
 * Collects page errors and console errors, minus expected ones. Resource 404s
 * (Storybook's favicon) are not component errors.
 */
export function collectErrors(page: Page, allow: RegExp[] = []) {
	const errors: string[] = []
	page.on('pageerror', (error) => errors.push(error.message))
	page.on('console', (message) => {
		const text = message.text()
		// A `[glaze]` warning is a dev guard naming a misuse: it fails like an error.
		if (message.type() !== 'error' && !/^\[glaze\]/.test(text)) return
		if (/^Failed to load resource/.test(text)) return
		if (!allow.some((pattern) => pattern.test(text))) errors.push(text)
	})
	return errors
}

// Storybook's id rules (`toId`, `storyNameFromExport`): a start-cased export
// name, then lower-case words joined by dashes.
const sanitize = (value: string) =>
	value
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
const exportName = (name: string) =>
	name
		.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
		.replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')

let fluidIndex: Map<string, string> | undefined
/**
 * `fluid-case/mode` → story id, read from the `fluidStory(case, mode)` exports
 * of stories/fluid (the stories are the only list of review states).
 */
function fluidStories() {
	if (fluidIndex) return fluidIndex
	fluidIndex = new Map()
	const dir = path.join(import.meta.dirname, '../../stories/fluid')
	for (const file of readdirSync(dir)) {
		if (!file.endsWith('.stories.tsx')) continue
		const source = readFileSync(path.join(dir, file), 'utf8')
		const title = /title: '([^']+)'/.exec(source)?.[1]
		if (!title) continue
		const story =
			/export const (\w+) = fluidStory\(\s*'([^']+)'(?:,\s*'([^']+)')?/g
		for (const [, name, fluidCase, mode = 'default'] of source.matchAll(
			story,
		)) {
			const key = `${fluidCase}/${mode}`
			// The first export of a scenario is its home; later ones are
			// references inside another component's file.
			if (!fluidIndex.has(key) || file.startsWith(fluidCase.slice(6)))
				fluidIndex.set(key, `${sanitize(title)}--${sanitize(exportName(name))}`)
		}
	}
	return fluidIndex
}

/**
 * Maps a fixture query
 * (`case=fluid-x&mode=y&theme=dark&shape=pill&size=compact&unmount`, the form
 * the shared Fluid semantics in verification/fluid/ are written in) to the
 * story that renders that scenario.
 */
export function fluidStoryUrl(search: string) {
	const params = new URLSearchParams(search)
	const key = `${params.get('case')}/${params.get('mode') ?? 'default'}`
	const id = fluidStories().get(key)
	if (!id) throw new Error(`No fluidStory for ${key} in stories/fluid`)
	const globals: Values = {}
	for (const name of ['theme', 'shape', 'size'])
		if (params.has(name)) globals[name] = params.get(name)!
	return storyUrl(id, globals, params.has('unmount') ? { unmount: true } : {})
}
