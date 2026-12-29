import type { Page } from '@playwright/test'

import { storyUrl } from '../storybook/story'
import { isAllowed } from './allowlist'

/** One dev diagnostic of Solid or StyleX, as it is printed to the console. */
export type Finding = {
	code: string
	/** `src/components/popover.tsx:186` (the compiler's source location), or ''. */
	at: string
	/** The last owners of the reporting computation, `›`-joined. */
	owner: string
	message: string
	story: string
}

const CODE = /^\[([A-Z][A-Z_]{6,})\]/

/**
 * Parses a console message of the Solid dev runtime or the StyleX dev server;
 * null for anything else.
 */
export function parseDiagnostic(text: string, story: string): Finding | null {
	// Two `stylex.props()` results on one element that set one property: which
	// wins hangs on the order of the sheet.
	if (text.startsWith('[stylex] '))
		return {
			code: 'STYLEX_TWO_RESULTS',
			at: '',
			owner: '',
			message: text.slice(9, 300),
			story,
		}
	const lines = text.split('\n')
	const code = CODE.exec(lines[0]!)?.[1]
	if (!code) return null
	// The follow-up line of a finding ("deeper evidence: ...") repeats its code.
	if (/^\[[A-Z_]+\] deeper evidence/.test(lines[0]!)) return null
	const at = lines
		.find((line) => /^\s+at /.test(line))
		?.trim()
		.replace(/^at https?:\/\/[^/]+\//, '')
		.replace(/\?[^:]*(?=:\d+:\d+$)/, '')
	const owner = lines.find((line) => /^\s+in /.test(line))?.trim() ?? ''
	return {
		code,
		at: at ?? '',
		owner: owner.replace(/^in /, '').split(' › ').slice(-3).join(' › '),
		message: lines[0]!.replace(CODE, '').trim().slice(0, 200),
		story,
	}
}

/** Collects the diagnostics a page prints while `story` is the open story. */
export function collectFindings(
	page: Page,
	story: () => string,
	found: Finding[],
) {
	page.on('console', (message) => {
		if (message.type() === 'debug') return
		const finding = parseDiagnostic(message.text(), story())
		if (finding && !isAllowed(finding)) found.push(finding)
	})
}

const INTERACTIVE = [
	'button',
	'[role=button]',
	'[role=combobox]',
	'[role=tab]',
	'[role=switch]',
	'[role=checkbox]',
	'[role=radio]',
	'[role=option]',
	'[role=menuitem]',
	'[role=slider]',
	'input:not([type=file])',
	'textarea',
	'[contenteditable=true]',
	'[tabindex="0"]',
].join(',')

/**
 * Light interaction: for the first few visible controls hover, click, type into
 * fields, step with the keyboard (opens and walks popups), then Escape. Anchors
 * are skipped (a story must stay on its iframe).
 */
export async function interact(page: Page, limit = 10) {
	const targets = await page.evaluate(
		({ selector, limit }) => {
			const seen = new Set<Element>()
			const out: { x: number; y: number; field: boolean }[] = []
			for (const element of document.querySelectorAll(selector)) {
				if (out.length >= limit) break
				if (seen.has(element) || element.closest('a[href]')) continue
				const style = getComputedStyle(element)
				const box = element.getBoundingClientRect()
				if (
					box.width < 4 ||
					box.height < 4 ||
					style.visibility === 'hidden' ||
					style.pointerEvents === 'none' ||
					(element as HTMLButtonElement).disabled ||
					element.getAttribute('aria-disabled') === 'true' ||
					box.bottom < 0 ||
					box.top > innerHeight
				)
					continue
				seen.add(element)
				out.push({
					x: box.left + box.width / 2,
					y: box.top + box.height / 2,
					field: /^(INPUT|TEXTAREA)$/.test(element.tagName),
				})
			}
			return out
		},
		{ selector: INTERACTIVE, limit },
	)
	for (const target of targets) {
		await page.mouse.move(target.x, target.y)
		await page.mouse.click(target.x, target.y)
		if (target.field) {
			await page.keyboard.type('a1')
			await page.keyboard.press('Backspace')
		} else {
			await page.keyboard.press('ArrowDown')
			await page.keyboard.press('ArrowDown')
			await page.keyboard.press('ArrowUp')
		}
		await page.waitForTimeout(40)
		await page.keyboard.press('Escape')
		await page.mouse.move(0, 0)
	}
}

/**
 * A story tagged `heavy` (`tags: ['heavy']`, read from `index.json`) renders a
 * measurement probe of hundreds of cases: it gets the ready budget its own spec
 * gives it, not the 20s every other story gets. A slow CI pod with four pages
 * loading at once took the region oracle past 20s (about 5s alone on a laptop).
 */
export const HEAVY = 'heavy'
export const STORY_READY_MS = 20_000

/**
 * Loads one story and waits for it to render (review stage or any story);
 * `tags` are its index entry's.
 */
export async function loadStory(
	page: Page,
	id: string,
	tags: readonly string[] = [],
) {
	await page.goto(storyUrl(id, { theme: 'light' }), {
		waitUntil: 'domcontentloaded',
	})
	await page.waitForFunction(
		() =>
			document.querySelector('[data-ready]') ||
			document.body.classList.contains('sb-show-errordisplay') ||
			(document.body.classList.contains('sb-show-main') &&
				(document.getElementById('storybook-root')?.children.length ?? 0) > 0),
		undefined,
		{ timeout: tags.includes(HEAVY) ? 120_000 : STORY_READY_MS },
	)
	await page.waitForTimeout(80)
}
