import type { Page } from '@playwright/test'

// The contrast guard: text and the controls a person must see to operate stay
// readable on whatever ground they stand. It is WCAG 2.2's minimum, measured
// from computed styles in the browser:
//
// - text (1.4.3): 4.5:1, or 3:1 when large (24px, or 18.66px bold). Every
//   element with its own text, and every text field's value, against the
//   colors painted beneath it;
// - controls (1.4.11): 3:1 for the part that shows the control is there and
//   where it stands: a slider's thumb against what lies under it and its
//   filled range against its rail, a switch's thumb or track, a checkbox's or
//   radio's box against the ground.
//
// The colors beneath a point are the stack `elementsFromPoint` reports (with
// pointer events forced on, so overlays and indicators count), composited top
// down: background colors and borders' fills, each times its element's
// opacity, down to an opaque one (the page's own ground if none). A gradient,
// an image, a canvas or media under the text makes the ground unknown: the
// check skips that point rather than guess (album art, maps, photos).
//
// Not measured:
// - disabled controls and their text (`disabled`, `aria-disabled="true"`,
//   `data-disabled`): WCAG exempts inactive components;
// - what is out of view: invisible, clipped by an overflow ancestor, or
//   scrolled past the tile;
// - the `exempt` entries a caller passes, each a selector with its reason, for
//   ink a design keeps faint on purpose (a placeholder slot, a future frame).
//
// Runs in scripts/sink-check.ts on every /sink tile, light and dark; the
// calibration (the 3:1 text floor, the exemptions) lives there.

/** One element the guard reads as too faint. */
export type ContrastFinding = {
	/** The scope it was found in (a tile id). */
	scope: string
	kind: 'text' | 'control'
	/** A readable path from the scope to the element. */
	at: string
	/** The text, or the control's role and part. */
	what: string
	ratio: number
	need: number
	fg: string
	bg: string
}

/** An element the guard leaves alone, and why. */
export type ContrastExemption = { selector: string; reason: string }

/**
 * Measures every scope (`scopeSelector` matches, e.g. one tile's demo; it must
 * be in the viewport, since grounds are read with `elementsFromPoint`) and
 * returns what falls short of WCAG's minimum, plus the exemption selectors
 * that matched something (a caller fails the ones that never do, as the
 * scrollbar guard does).
 */
export async function findContrastProblems(
	page: Page,
	scopeSelector: string,
	exempt: readonly ContrastExemption[] = [],
): Promise<{ findings: ContrastFinding[]; usedExemptions: string[] }> {
	await page.addStyleTag({
		content: '*{pointer-events:auto!important}',
	})
	const result = await page.evaluate(audit, {
		scopeSelector,
		exempt: exempt.map((e) => e.selector),
	})
	await page.evaluate(() => {
		const tags = [...document.querySelectorAll('style')].filter(
			(tag) => tag.textContent === '*{pointer-events:auto!important}',
		)
		for (const tag of tags) tag.remove()
	})
	return result
}

// Runs in the page: self-contained, nothing from module scope.
function audit(input: { scopeSelector: string; exempt: string[] }): {
	findings: ContrastFinding[]
	usedExemptions: string[]
} {
	type RGBA = [number, number, number, number]
	const findings: ContrastFinding[] = []
	const used = new Set<string>()

	const canvas = document.createElement('canvas')
	canvas.width = canvas.height = 1
	const ctx = canvas.getContext('2d', { willReadFrequently: true })!
	const cache = new Map<string, RGBA | null>()
	// Any CSS color (oklch, color-mix, …) through the canvas, which resolves
	// it to sRGB; `null` for transparent or unparsable.
	const parse = (value: string): RGBA | null => {
		if (cache.has(value)) return cache.get(value)!
		let out: RGBA | null = null
		if (value && value !== 'transparent' && value !== 'none') {
			ctx.clearRect(0, 0, 1, 1)
			ctx.fillStyle = 'rgba(0,0,0,0)'
			ctx.fillStyle = value
			ctx.fillRect(0, 0, 1, 1)
			const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
			out = a === 0 ? null : [r, g, b, a / 255]
		}
		cache.set(value, out)
		return out
	}
	const over = (top: RGBA, under: RGBA): RGBA => {
		const a = top[3] + under[3] * (1 - top[3])
		if (a === 0) return [0, 0, 0, 0]
		const mix = (i: number) =>
			(top[i] * top[3] + under[i] * under[3] * (1 - top[3])) / a
		return [mix(0), mix(1), mix(2), a]
	}
	const lum = ([r, g, b]: RGBA) => {
		const ch = (v: number) => {
			const c = v / 255
			return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
		}
		return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)
	}
	const ratio = (a: RGBA, b: RGBA) => {
		const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m)
		return (x + 0.05) / (y + 0.05)
	}
	const hex = (c: RGBA) =>
		'#' +
		c
			.slice(0, 3)
			.map((v) => Math.round(v).toString(16).padStart(2, '0'))
			.join('')

	const opacityOf = (el: Element) => {
		let o = 1
		for (let n: Element | null = el; n; n = n.parentElement)
			o *= Number(getComputedStyle(n).opacity)
		return o
	}
	const exempted = (el: Element) => {
		for (const sel of input.exempt)
			if (el.closest(sel)) {
				used.add(sel)
				return true
			}
		return false
	}
	const disabled = (el: Element) =>
		!!el.closest(
			'[disabled], [aria-disabled="true"], [data-disabled]:not([data-disabled="false"])',
		)
	// Inside every clipping ancestor up to the scope, and inside the scope.
	const inView = (el: Element, x: number, y: number, scope: Element) => {
		if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false
		for (let n: Element | null = el; n; n = n.parentElement) {
			const st = getComputedStyle(n)
			if (st.visibility === 'hidden' || st.display === 'none') return false
			if (
				n === scope ||
				st.overflowX !== 'visible' ||
				st.overflowY !== 'visible' ||
				st.clipPath !== 'none'
			) {
				const r = n.getBoundingClientRect()
				if (x < r.left || x > r.right || y < r.top || y > r.bottom) return false
				if (st.clipPath.startsWith('inset(50%')) return false
			}
			if (n === scope) return true
		}
		return true
	}
	// An element's own fills, bottom up: its background, then the
	// `::before` / `::after` boxes that cover it (FF paints buttons' and
	// thumbs' fills there).
	const fills = (el: Element): RGBA[] | null => {
		const st = getComputedStyle(el)
		if (st.backgroundImage !== 'none') return null
		const out: RGBA[] = []
		const own = parse(st.backgroundColor)
		if (own) out.push(own)
		const box = el.getBoundingClientRect()
		for (const pseudo of ['::before', '::after']) {
			const ps = getComputedStyle(el, pseudo)
			if (ps.content === 'none' || ps.display === 'none') continue
			const w = parseFloat(ps.width)
			const h = parseFloat(ps.height)
			if (!(w >= box.width * 0.6 && h >= box.height * 0.6)) continue
			if (ps.backgroundImage !== 'none') return null
			const c = parse(ps.backgroundColor)
			if (c) out.push([c[0], c[1], c[2], c[3] * Number(ps.opacity)])
		}
		return out
	}
	const MEDIA = new Set(['IMG', 'SVG', 'CANVAS', 'VIDEO', 'PICTURE', 'IFRAME'])
	// The ground at (x, y) under `self` (excluded with its subtree), composited
	// down to an opaque color; null when an image or gradient is in the way.
	const ground = (x: number, y: number, self: Element): RGBA | null => {
		const stack = document.elementsFromPoint(x, y)
		const layers: RGBA[] = []
		for (const el of stack) {
			if (self.contains(el) && el !== self) continue
			if (el === self) continue
			const st = getComputedStyle(el)
			if (MEDIA.has(el.tagName.toUpperCase()) && !el.closest('button, [role]'))
				return null
			if (el.tagName.toUpperCase() === 'IMG' || el.tagName === 'CANVAS')
				return null
			const own = fills(el)
			if (!own) return null
			const o = opacityOf(el)
			let opaque = false
			for (const c of own.toReversed()) {
				layers.push([c[0], c[1], c[2], c[3] * o])
				if (c[3] * o >= 0.999) {
					opaque = true
					break
				}
			}
			if (opaque) break
		}
		let out: RGBA = [255, 255, 255, 1]
		const root =
			parse(getComputedStyle(document.body).backgroundColor) ??
			parse(getComputedStyle(document.documentElement).backgroundColor)
		if (root) out = [root[0], root[1], root[2], 1]
		for (let i = layers.length - 1; i >= 0; i--) out = over(layers[i], out)
		return out
	}
	const path = (el: Element, scope: Element) => {
		const parts: string[] = []
		for (let n: Element | null = el; n && n !== scope; n = n.parentElement) {
			const role = n.getAttribute('role')
			const label = n.getAttribute('aria-label')
			parts.unshift(
				n.tagName.toLowerCase() +
					(role ? `[role=${role}]` : '') +
					(label ? `[aria-label="${label}"]` : ''),
			)
		}
		return parts.slice(-4).join(' > ')
	}
	// Tokens resolve through oklch and color-mix to 8-bit sRGB: a pair on the
	// line can land a hair either side of it.
	const TOLERANCE = 0.05
	const textNeed = (st: CSSStyleDeclaration) => (isLarge(st) ? 3 : 4.5)
	const isLarge = (st: CSSStyleDeclaration) => {
		const size = parseFloat(st.fontSize)
		const wght = /'wght'\s+(\d+)/.exec(st.fontVariationSettings)
		const weight = Math.max(
			Number(st.fontWeight) || 400,
			wght ? Number(wght[1]) : 0,
		)
		return size >= 24 || (size >= 18.66 && weight >= 700)
	}

	for (const scope of document.querySelectorAll(input.scopeSelector)) {
		const id = scope.closest('[id]')?.id ?? input.scopeSelector

		// Text: each element's own text runs, and text fields' values.
		const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT)
		const seen = new Set<Element>()
		for (let node = walker.nextNode(); node; node = walker.nextNode()) {
			const el = node.parentElement
			if (!el || seen.has(el) || !node.textContent?.trim()) continue
			const range = document.createRange()
			range.selectNodeContents(node)
			const rect = [...range.getClientRects()].find(
				(r) => r.width > 1 && r.height > 1,
			)
			if (!rect) continue
			seen.add(el)
			const x = rect.left + rect.width / 2
			const y = rect.top + rect.height / 2
			const st = getComputedStyle(el)
			if (!inView(el, x, y, scope) || disabled(el) || exempted(el)) continue
			const o = opacityOf(el)
			if (o < 0.05) continue
			const fill = st.webkitTextFillColor
			const color = parse(fill && fill !== st.color ? fill : st.color)
			if (!color) continue
			// The text's own element may paint the ground (a pill, a chip).
			const bg = ground(x, y, el)
			if (!bg) continue
			let under = bg
			for (const c of fills(el) ?? [])
				under = over([c[0], c[1], c[2], c[3] * o], under)
			const fg = over([color[0], color[1], color[2], color[3] * o], under)
			const r = ratio(fg, under)
			const need = textNeed(st)
			if (r < need - TOLERANCE)
				findings.push({
					scope: id,
					kind: 'text',
					at: path(el, scope),
					what: node.textContent.trim().slice(0, 40),
					ratio: Math.round(r * 100) / 100,
					need,
					fg: hex(fg),
					bg: hex(under),
				})
		}
		for (const field of scope.querySelectorAll<
			HTMLInputElement | HTMLTextAreaElement
		>(
			'input:not([type]), input[type=text], input[type=search], input[type=email], input[type=tel], input[type=url], input[type=number], input[type=password], textarea',
		)) {
			if (!field.value || disabled(field) || exempted(field)) continue
			const r = field.getBoundingClientRect()
			if (r.width < 2 || r.height < 2) continue
			const x = r.left + Math.min(12, r.width / 2)
			const y = r.top + r.height / 2
			if (!inView(field, x, y, scope)) continue
			const st = getComputedStyle(field)
			const color = parse(st.color)
			const bg = ground(x, y, field)
			if (!color || !bg) continue
			let under = bg
			for (const c of fills(field) ?? []) under = over(c, under)
			const o = opacityOf(field)
			const fg = over([color[0], color[1], color[2], color[3] * o], under)
			const ratioValue = ratio(fg, under)
			const need = textNeed(st)
			if (ratioValue < need - TOLERANCE)
				findings.push({
					scope: id,
					kind: 'text',
					at: path(field, scope),
					what: `value "${field.value.slice(0, 30)}"`,
					ratio: Math.round(ratioValue * 100) / 100,
					need,
					fg: hex(fg),
					bg: hex(under),
				})
		}

		// Controls: the best contrast any paint of the part (its fills, border,
		// outline, ring shadow, or a child's, like a switch's thumb) reaches
		// against the ground beneath it, sampled at its center and just inside
		// its top edge (a ring thumb's ring stands off the rail there).
		const paints = (el: Element): RGBA[] => {
			const st = getComputedStyle(el)
			const out: RGBA[] = [...(fills(el) ?? [])]
			const add = (v: string) => {
				const c = parse(v)
				if (c) out.push(c)
			}
			if (parseFloat(st.borderTopWidth) >= 1) add(st.borderTopColor)
			if (parseFloat(st.outlineWidth) >= 1 && st.outlineStyle !== 'none')
				add(st.outlineColor)
			// A ring drawn as a spread shadow: `color 0px 0px 0px Npx`.
			for (const m of st.boxShadow.matchAll(
				/((?:rgba?|oklch|oklab|color|lab|lch|hsla?)\([^)]*\))\s+0px\s+0px\s+0px\s+(\d+(?:\.\d+)?)px/g,
			))
				if (Number(m[2]) >= 1) add(m[1])
			if (el instanceof SVGElement) {
				add(st.stroke)
				add(st.fill)
			}
			return out
		}
		type Got = { ratio: number; fg: RGBA; bg: RGBA }
		// `outside` is left out of the ground: the control itself, so what lies
		// under it is the rail or the tile.
		const measure = (el: Element, outside: Element): Got | null => {
			let top: Got | null = null
			for (const part of [el, ...el.querySelectorAll('*')]) {
				const r = part.getBoundingClientRect()
				if (r.width < 2 || r.height < 2) continue
				const o = opacityOf(part)
				if (o < 0.05) continue
				const own = paints(part)
				if (!own.length) continue
				const x = r.left + r.width / 2
				for (const y of [r.top + r.height / 2, r.top + 1]) {
					const bg = ground(x, y, part === el ? outside : part)
					if (!bg) continue
					for (const p of own) {
						const c = over([p[0], p[1], p[2], p[3] * o], bg)
						const ratioValue = ratio(c, bg)
						if (!top || ratioValue > top.ratio)
							top = { ratio: ratioValue, fg: c, bg }
					}
				}
			}
			return top
		}
		const visible = (el: Element) => {
			if (disabled(el) || exempted(el)) return false
			const r = el.getBoundingClientRect()
			if (r.width < 2 || r.height < 2) return false
			return inView(el, r.left + r.width / 2, r.top + r.height / 2, scope)
		}
		// `alsoOutside`: a second ground to try (a slider's range counts
		// against its rail or against the tile the rail stands on).
		const control = (el: Element, what: string, alsoOutside?: Element) => {
			if (!visible(el)) return
			let got = measure(el, el)
			if (alsoOutside) {
				const other = measure(el, alsoOutside)
				if (other && (!got || other.ratio > got.ratio)) got = other
			}
			// Nothing measurable (no paint of its own, or an image beneath):
			// drawn some other way, left to the eye.
			if (!got || got.ratio >= 3 - TOLERANCE) return
			findings.push({
				scope: id,
				kind: 'control',
				at: path(el, scope),
				what,
				ratio: Math.round(got.ratio * 100) / 100,
				need: 3,
				fg: hex(got.fg),
				bg: hex(got.bg),
			})
		}
		for (const thumb of scope.querySelectorAll('[data-slot="slider-thumb"]'))
			control(thumb, 'slider thumb')
		// The filled range against its rail: the value a slider shows.
		for (const fill of scope.querySelectorAll('[data-slot="slider-indicator"]'))
			control(
				fill,
				'slider range',
				fill.closest('[data-slot="slider-track"]') ?? undefined,
			)
		for (const sw of scope.querySelectorAll('[role=switch]'))
			control(sw.tagName === 'INPUT' ? sw.parentElement! : sw, 'switch')
		// Checkboxes and radios drawn as a box; a segment, a card or a star
		// that takes the role is read by its text instead.
		for (const box of scope.querySelectorAll(
			'[data-slot="checkbox"], [data-slot="radio"], input[type=checkbox], input[type=radio]',
		)) {
			const r = box.getBoundingClientRect()
			if (r.width > 32 || r.height > 32 || opacityOf(box) < 0.05) continue
			control(
				box,
				box.getAttribute('data-slot') ?? `${(box as HTMLInputElement).type}`,
			)
		}
	}
	return {
		findings,
		usedExemptions: [...used],
	}
}
