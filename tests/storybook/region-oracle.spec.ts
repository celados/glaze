import { expect, test, type Page } from '@playwright/test'

import { storyUrl } from './story'

// The region oracle (docs/color-regions.md, plan step 3). Every ground × the 25
// stock brands × mode (light, dark, system under a light and a dark
// color-scheme), each region holding a Button, a checked and an off Switch, a
// checked Checkbox, a Badge, a Progress bar, a Field with an error (on `solid`
// inside a clickable Card), an open Select and a standalone ColorPicker panel
// (stories/previews/region-oracle-probe.tsx). On the tint and solid grounds it
// measures what is painted, WCAG 2 contrast against what is actually behind
// (the ancestors' fills composited, pseudo-element fills and inset washes
// included):
//
// - every visible text, and an input's value: ≥ 4.5:1;
// - every mark identified by its shape alone (the checked Switch track and
//   Checkbox box, the Progress bar, the glyph on each, the off Switch's edge
//   and thumb) and the focus ring: ≥ 3:1;
// - the open Select's list and the ColorPicker panel paint exactly as on the
//   page ground, same brand and mode;
// - under a real pointer: the primary Button's label, hovered and pressed, on
//   both grounds, ≥ 4.5:1; on `solid`, every text of the hovered Card as on
//   the page's hovered Card (≥ 4.5:1 where the page reaches it).

type Measure = { label: string; ratio: number }
type Case = {
	id: string
	texts: Measure[]
	marks: Measure[]
	paints: string[]
}

type Oracle = {
	texts: (root: Element, skip?: Element[]) => Measure[]
	marks: (section: Element) => Measure[]
	settle: (el: Element) => Promise<void>
}

declare global {
	interface Window {
		oracle: Oracle
	}
}

/** Puts the measuring helpers on `window.oracle`. */
async function install(page: Page) {
	await page.evaluate(() => {
		const canvas = document.createElement('canvas')
		canvas.width = 1
		canvas.height = 1
		const ctx = canvas.getContext('2d', { willReadFrequently: true })!
		// CSS colors painted bottom first on a fresh canvas, as sRGB.
		const paint = (layers: string[]) => {
			ctx.clearRect(0, 0, 1, 1)
			for (const layer of layers) {
				ctx.fillStyle = layer
				ctx.fillRect(0, 0, 1, 1)
			}
			const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
			return { rgb: [r, g, b], alpha: a / 255 }
		}
		const opaque = (color: string) => paint([color]).alpha === 1
		// An inset shadow whose spread covers the box: a wash over the fill.
		const wash = (shadow: string, box: DOMRect) => {
			const m =
				/^(.+?\)) -?[\d.]+px -?[\d.]+px -?[\d.]+px ([\d.]+)px inset$/.exec(
					shadow,
				)
			return m && parseFloat(m[2]) * 2 >= Math.max(box.width, box.height)
				? m[1]
				: null
		}
		// An element's fill, its inset wash, and its `::before` when that covers
		// it (a Button's fill layer; a smaller one, an icon, is not behind text).
		const fills = (el: Element) => {
			const style = getComputedStyle(el)
			const before = getComputedStyle(el, '::before')
			const box = el.getBoundingClientRect()
			const covers =
				before.content !== 'none' &&
				Math.abs(parseFloat(before.width) - box.width) <= 4 &&
				Math.abs(parseFloat(before.height) - box.height) <= 4
			const layers = [style.backgroundColor]
			const over = wash(style.boxShadow, box)
			if (over) layers.push(over)
			if (covers) layers.push(before.backgroundColor)
			return layers
		}
		// The fills behind (and of) `el`, bottom first, down from the nearest
		// opaque one.
		const stack = (el: Element | null) => {
			const layers: string[] = []
			for (let node = el; node; node = node.parentElement) {
				const own = fills(node)
				layers.unshift(...own)
				if (opaque(own[0])) break
			}
			return layers
		}
		const luminance = ([r, g, b]: number[]) => {
			const [R, G, B] = [r, g, b].map((v) => {
				const c = v / 255
				return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
			})
			return 0.2126 * R + 0.7152 * G + 0.0722 * B
		}
		const contrast = (a: number[], b: number[]) => {
			const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
			return (hi + 0.05) / (lo + 0.05)
		}
		// A color (text, glyph, fill, edge) against the stack behind it.
		const against = (color: string, behind: string[]) =>
			contrast(paint([...behind, color]).rgb, paint(behind).rgb)
		const visible = (el: Element) =>
			el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
			el.getBoundingClientRect().width > 1 &&
			!el.closest('[aria-hidden="true"]')
		const label = (el: Element) =>
			`${el.closest('[data-probe]')?.getAttribute('data-probe') ?? el.tagName.toLowerCase()}:${(el.textContent ?? (el as HTMLInputElement).value ?? '').trim().slice(0, 20)}`
		// Every visible text under `root` (a direct text node, or a text
		// input's value) against what is behind it.
		const texts = (root: Element, skip: Element[] = []) => {
			const out: Measure[] = []
			for (const el of [root, ...root.querySelectorAll('*')]) {
				if (skip.some((s) => s.contains(el)) || !visible(el)) continue
				const text = [...el.childNodes].some(
					(n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim(),
				)
				const value =
					el instanceof HTMLInputElement &&
					el.type === 'text' &&
					el.value.trim() !== ''
				if (!text && !value) continue
				out.push({
					label: label(el),
					ratio: against(getComputedStyle(el).color, stack(el)),
				})
			}
			return out
		}
		// Waits out the transitions under `el` (and its pseudo-elements).
		const settle = async (el: Element) => {
			await Promise.all(
				el.getAnimations({ subtree: true }).map((a) => a.finished),
			)
			await new Promise((done) =>
				requestAnimationFrame(() => requestAnimationFrame(done)),
			)
		}
		const marks = (section: Element) => {
			const out: Measure[] = []
			const mark = (name: string, el: Element | null, color?: string) => {
				if (!el)
					throw new Error(`${section.getAttribute('data-case')}: no ${name}`)
				const behind = color ? stack(el) : stack(el.parentElement)
				out.push({
					label: name,
					ratio: against(color ?? getComputedStyle(el).backgroundColor, behind),
				})
			}
			// Selected by role and the probe markers (the DOM contract keeps the
			// components' own parts to their files).
			const track = section.querySelector(
				'[data-probe="switch"][aria-checked="true"]',
			)
			mark('switch track', track)
			mark(
				'switch thumb',
				track,
				getComputedStyle(track!.firstElementChild!).backgroundColor,
			)
			// Off, the track's edge (its outline, else its fill) and the thumb read
			// against the ground.
			const off = section.querySelector(
				'[data-probe="switch-off"][aria-checked="false"]',
			)
			const offStyle = getComputedStyle(off!)
			if (
				offStyle.outlineStyle !== 'none' &&
				parseFloat(offStyle.outlineWidth) > 0 &&
				paint([offStyle.outlineColor]).alpha > 0
			)
				// An inner outline, drawn over the track's own fill.
				mark('switch off edge', off, offStyle.outlineColor)
			else mark('switch off edge', off)
			mark(
				'switch off thumb',
				off,
				getComputedStyle(off!.firstElementChild!).backgroundColor,
			)
			const box = section.querySelector(
				'[data-probe="checkbox"][aria-checked="true"]',
			)
			mark('checkbox box', box)
			// The tick is the indicator's first mark (the dash follows it).
			mark(
				'checkbox tick',
				box,
				getComputedStyle(box!.querySelector('svg')!).color,
			)
			// The bar is the track's only child.
			const bar = section.querySelector('[data-probe="progress"]')!
				.firstElementChild!.firstElementChild
			mark('progress bar', bar)
			mark('focus ring', section.querySelector('[data-probe="focus-ring"]'))
			return out
		}
		window.oracle = { texts, marks, settle }
	})
}

test('regions: proven inks, controls against their ground, popups on the page', async ({
	page,
}) => {
	test.setTimeout(300_000)
	await page.goto(storyUrl('probes--region-oracle'))
	await expect(page.locator('[data-ready]')).toHaveCount(1, {
		timeout: 120_000,
	})
	await install(page)
	const cases = await page.evaluate(() => {
		const { texts, marks } = window.oracle
		const out: Case[] = []
		for (const section of document.querySelectorAll<HTMLElement>(
			'[data-case]',
		)) {
			const list = section.querySelector('[role="listbox"]')!
			const picker = section.querySelector('[data-probe="picker"]')!
			// The list's paint (its fill, each row's fill and text) and the
			// picker panel's.
			const paints = [
				list,
				...list.querySelectorAll('[role="option"]'),
				picker,
			].map((el) => {
				const style = getComputedStyle(el)
				return `${style.backgroundColor} ${style.color}`
			})
			out.push({
				id: section.dataset.case!,
				texts: texts(section, [list]),
				marks: marks(section),
				paints,
			})
		}
		return out
	})
	// 3 grounds × the stock brands × 4 modes; the probe says how many brands
	// it renders, so a brand added to theme-catalog joins the proof as is.
	const brandCount = Number(
		await page.locator('[data-brands]').getAttribute('data-brands'),
	)
	expect(brandCount).toBeGreaterThan(1)
	expect(cases.length).toBe(3 * brandCount * 4)

	const failures: string[] = []
	const least: Record<string, { ratio: number; where: string }> = {}
	const note = (kind: string, m: Measure, id: string) => {
		const seen = least[kind]
		if (!seen || m.ratio < seen.ratio)
			least[kind] = { ratio: m.ratio, where: `${id} ${m.label}` }
	}
	const check = (kind: string, ms: Measure[], id: string, bound: number) => {
		for (const m of ms) {
			note(kind, m, id)
			if (m.ratio < bound)
				failures.push(
					`${id} ${kind} ${m.label} ${m.ratio.toFixed(2)} < ${bound}`,
				)
		}
	}
	const paints = new Map(cases.map((c) => [c.id, c.paints]))
	const colored = cases.filter((c) => !c.id.startsWith('page/'))
	for (const c of colored) {
		const [ground, id, mode] = c.id.split('/')
		expect(c.texts.length, `${c.id} texts`).toBeGreaterThan(8)
		check(`${ground} text`, c.texts, c.id, 4.5)
		for (const m of c.marks) check(`${ground} ${m.label}`, [m], c.id, 3)
		const onPage = paints.get(`page/${id}/${mode}`)
		if (JSON.stringify(c.paints) !== JSON.stringify(onPage))
			failures.push(
				`${c.id} popups ${JSON.stringify(c.paints)} ≠ page ${JSON.stringify(onPage)}`,
			)
	}

	// Under the pointer: the primary hovered, then pressed; the Card hovered.
	// The pointer cases: the same regions holding only the primary Button and
	// a clickable Card (on `solid`, and its twin on the page), so a pointer step
	// does not run the open lists' and pickers' pointer handlers.
	await page.goto(storyUrl('probes--region-oracle-pointer'))
	await expect(page.locator('[data-ready]')).toHaveCount(1, {
		timeout: 120_000,
	})
	await install(page)
	expect(await page.locator('[data-case]').count()).toBe(cases.length)
	const hoveredCards = new Map<string, Measure[]>()
	for (const c of cases) {
		const [ground] = c.id.split('/')
		const at = `[data-case="${c.id}"]`
		if (ground !== 'page') {
			const primary = page.locator(`${at} [data-probe="primary"]`)
			await primary.hover()
			const label = (when: string) =>
				primary.evaluate(async (el, when) => {
					await window.oracle.settle(el)
					return window.oracle
						.texts(el)
						.map((m) => ({ ...m, label: `${m.label} ${when}` }))
				}, when)
			check(`${ground} primary hovered`, await label('hovered'), c.id, 4.5)
			await page.mouse.down()
			check(`${ground} primary pressed`, await label('pressed'), c.id, 4.5)
			await page.mouse.up()
		}
		if (ground !== 'tint') {
			const card = page.locator(`${at} [data-probe="card"]`)
			await card.getByRole('button', { name: 'Open the card' }).hover()
			const hovered = await card.evaluate(async (el) => {
				await window.oracle.settle(el)
				return window.oracle.texts(el)
			})
			expect(hovered.length, `${c.id} card texts`).toBeGreaterThan(2)
			hoveredCards.set(c.id, hovered)
		}
		await page.mouse.move(0, 0)
	}
	// A hovered Card on `solid` is the page's hovered Card: each text reads at
	// 4.5:1, or where the page's own hover wash takes it lower (FF's muted text
	// on a hovered card, 4.35:1 in light), as well as there.
	for (const [id, hovered] of hoveredCards) {
		const [ground, brandId, mode] = id.split('/')
		if (ground !== 'solid') continue
		const twin = hoveredCards.get(`page/${brandId}/${mode}`)!
		expect(
			hovered.map((m) => m.label),
			id,
		).toEqual(twin.map((m) => m.label))
		hovered.forEach((m, i) => {
			const bound = Math.min(4.5, twin[i]!.ratio - 0.01)
			note('solid card hovered text', m, id)
			if (m.ratio < bound)
				failures.push(
					`${id} card hovered ${m.label} ${m.ratio.toFixed(2)} < ${bound.toFixed(2)} (page ${twin[i]!.ratio.toFixed(2)})`,
				)
		})
	}

	console.log(
		Object.entries(least)
			.map(([kind, m]) => `${kind}: min ${m.ratio.toFixed(2)} (${m.where})`)
			.join('\n'),
	)
	expect(failures).toEqual([])
})
