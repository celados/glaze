import { tooltipStyle } from '@celados/glaze/stylex/tooltip'
import { brand, font, motion } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createMemo, createSignal, For, onSettled, Show } from 'solid-js'

// FF's InspectOverlay (lib/docs/InspectOverlay.tsx), a design inspector over
// an example's frame: pixel rulers along the top and left of the stage, and
// on hover the deepest element under the pointer measured: guides at its box
// edges, its padding and flex/grid gaps as green strips, and a readout of tag,
// display, size, padding, margin, gap and type. Controls measure whole. Only
// the stage takes the pointer, so the tab bar stays usable and the demo holds
// still while it is inspected; a menu or listbox the demo holds open is
// inspectable where it overlaps the stage.

const ACCENT = brand.accent
const GREEN = 'rgba(153, 255, 201, 0.35)'
const GREEN_LINE = 'rgba(83, 214, 145, 0.9)'
const CONTENT_FILL = `color-mix(in oklab, ${brand.accent} 20%, transparent)`
const BAND_OPACITY = 0.16
const RULER_TOP = 18
const RULER_LEFT = 22
const STEP = 8
const LABEL_STEP = 32

const fadeIn = stylex.keyframes({ from: { opacity: 0 } })
const slideDown = stylex.keyframes({ from: { transform: 'translateY(-4px)' } })
const slideRight = stylex.keyframes({ from: { transform: 'translateX(-4px)' } })

const s = stylex.create({
	layer: {
		position: 'absolute',
		inset: 0,
		pointerEvents: 'none',
		overflow: 'hidden',
		borderRadius: 'inherit',
		animationName: fadeIn,
		animationDuration: motion.moderateSpringDuration,
		animationTimingFunction: motion.moderateSpringEasing,
	},
	rulers: { zIndex: 10, color: ACCENT },
	cross: { zIndex: 60 },
	readoutLayer: {
		position: 'absolute',
		inset: 0,
		zIndex: 80,
		pointerEvents: 'none',
	},
	slideDown: {
		position: 'absolute',
		inset: 0,
		animationName: slideDown,
		animationDuration: motion.moderateSpringDuration,
		animationTimingFunction: motion.moderateSpringEasing,
	},
	slideRight: {
		position: 'absolute',
		inset: 0,
		animationName: slideRight,
		animationDuration: motion.moderateSpringDuration,
		animationTimingFunction: motion.moderateSpringEasing,
	},
	svg: { position: 'absolute', overflow: 'visible' },
	capture: { position: 'absolute', pointerEvents: 'auto', cursor: 'crosshair' },
	box: { position: 'absolute' },
	fill: { backgroundColor: CONTENT_FILL },
	strip: {
		position: 'absolute',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: GREEN,
	},
	gapStrip: { outline: `1px dashed ${GREEN_LINE}`, outlineOffset: -1 },
	stripLabel: {
		fontFamily: font.mono,
		fontSize: 9,
		lineHeight: 1,
		fontVariationSettings: font.semibold,
	},
	guide: { position: 'absolute', backgroundColor: ACCENT, opacity: 0.55 },
	readout: {
		position: 'absolute',
		maxWidth: 240,
		paddingInline: 14,
		paddingBlock: 16,
		fontFamily: font.mono,
		fontSize: 11,
		lineHeight: '16px',
		display: 'block',
		width: 'max-content',
		whiteSpace: 'normal',
		textTransform: 'none',
		letterSpacing: 'normal',
	},
	strong: { fontVariationSettings: font.semibold },
	pos: (left: number, top: number, width: number, height: number) => ({
		left,
		top,
		width,
		height,
	}),
	at: (left: number, top: number, transform: string) => ({
		left,
		top,
		transform,
	}),
})

type Box = { left: number; top: number; width: number; height: number }
type Strip = Box & { label: string }
type Target = Box & {
	content: Box
	padStrips: Strip[]
	gapStrips: Strip[]
	anchor: string
	meta: string
	padding: string
	margin: string
	gap: string | null
	font: {
		size: string
		family: string
		weight: string
		tracking: string
		color: string
	} | null
}

function rgbToHex(rgb: string) {
	const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(rgb)
	if (!m) return rgb
	const hex = (n: string) =>
		Math.round(parseFloat(n)).toString(16).padStart(2, '0')
	return `#${hex(m[1]!)}${hex(m[2]!)}${hex(m[3]!)}`
}

function boxShorthand(t: number, r: number, b: number, l: number) {
	const R = Math.round
	if (t === r && r === b && b === l) return `${R(t)}px`
	if (t === b && l === r) return `${R(t)}px ${R(r)}px`
	return `${R(t)}px ${R(r)}px ${R(b)}px ${R(l)}px`
}

const wrapsText = (el: Element) =>
	Array.from(el.childNodes).some(
		(n) => n.nodeType === 3 && (n.textContent ?? '').trim().length > 0,
	)

const CONTROL_SELECTOR = [
	'button',
	'a[href]',
	'input',
	'select',
	'textarea',
	'summary',
	...[
		'button',
		'link',
		'tab',
		'option',
		'menuitem',
		'menuitemcheckbox',
		'menuitemradio',
		'checkbox',
		'radio',
		'switch',
		'combobox',
		'slider',
		'searchbox',
		'textbox',
		'spinbutton',
		'treeitem',
	].map((role) => `[role="${role}"]`),
].join(',')

const REPLACED = new Set(['svg', 'img', 'video', 'canvas', 'picture', 'iframe'])

/** A part designed as a box of its own: replaced content, a named slot, or anything painting padding, border or ground. */
function isDesignedPart(el: Element) {
	if (REPLACED.has(el.tagName.toLowerCase())) return true
	if (el.getAttribute('aria-hidden') === 'true') return false
	if (el.hasAttribute('data-slot')) return true
	const cs = getComputedStyle(el)
	const px = (v: string) => parseFloat(v) || 0
	if (
		px(cs.paddingTop) +
			px(cs.paddingRight) +
			px(cs.paddingBottom) +
			px(cs.paddingLeft) >
		0
	)
		return true
	if (
		px(cs.borderTopWidth) +
			px(cs.borderRightWidth) +
			px(cs.borderBottomWidth) +
			px(cs.borderLeftWidth) >
		0
	)
		return true
	if (
		cs.backgroundColor !== 'rgba(0, 0, 0, 0)' &&
		cs.backgroundColor !== 'transparent'
	)
		return true
	return cs.backgroundImage !== 'none'
}

/** The element a hit measures: itself, or the control it is an anonymous part of. */
function snapToControl(hit: Element, root: Element): HTMLElement {
	let svg = (hit as SVGElement).ownerSVGElement
	while (svg?.ownerSVGElement) svg = svg.ownerSVGElement
	if (svg) hit = svg
	if (hit.matches(CONTROL_SELECTOR) || isDesignedPart(hit))
		return hit as HTMLElement
	for (
		let n = hit.parentElement;
		n && n !== root && n !== document.body;
		n = n.parentElement
	) {
		if (n.matches(CONTROL_SELECTOR)) return n
		if (isDesignedPart(n)) return hit as HTMLElement
	}
	return hit as HTMLElement
}

/** The readout's font weight: the variation axes when set (Glaze drives weight through them), else the CSS weight. */
function weightOf(cs: CSSStyleDeclaration) {
	const fvs = cs.fontVariationSettings
	if (!fvs || fvs === 'normal') return cs.fontWeight
	const wght = /wght["'\s]+([\d.]+)/.exec(fvs)?.[1]
	const opsz = /opsz["'\s]+([\d.]+)/.exec(fvs)?.[1]
	const parts = [wght && `wght ${wght}`, opsz && `opsz ${opsz}`].filter(Boolean)
	return parts.length ? parts.join(' · ') : cs.fontWeight
}

function measure(
	el: HTMLElement,
	part: HTMLElement,
	origin: { x: number; y: number },
): Target {
	const r = el.getBoundingClientRect()
	const cs = getComputedStyle(el)
	const n = (v: string) => parseFloat(v) || 0
	const [pt, pr, pb, pl] = [
		cs.paddingTop,
		cs.paddingRight,
		cs.paddingBottom,
		cs.paddingLeft,
	].map(n) as [number, number, number, number]
	const [mt, mr, mb, ml] = [
		cs.marginTop,
		cs.marginRight,
		cs.marginBottom,
		cs.marginLeft,
	].map(n) as [number, number, number, number]
	const left = r.left - origin.x
	const top = r.top - origin.y
	const { width, height } = r
	const padStrips: Strip[] = []
	if (pt > 0)
		padStrips.push({
			left,
			top,
			width,
			height: pt,
			label: String(Math.round(pt)),
		})
	if (pb > 0)
		padStrips.push({
			left,
			top: top + height - pb,
			width,
			height: pb,
			label: String(Math.round(pb)),
		})
	if (pl > 0)
		padStrips.push({
			left,
			top: top + pt,
			width: pl,
			height: height - pt - pb,
			label: String(Math.round(pl)),
		})
	if (pr > 0)
		padStrips.push({
			left: left + width - pr,
			top: top + pt,
			width: pr,
			height: height - pt - pb,
			label: String(Math.round(pr)),
		})

	// The gap the hovered part sits in: the nearest flex/grid row on the way up.
	let gapHost: HTMLElement = el
	let gapCs = cs
	for (
		let node: HTMLElement | null = part;
		node && node !== el;
		node = node.parentElement
	) {
		const ncs = getComputedStyle(node)
		if (
			(ncs.display.includes('flex') || ncs.display.includes('grid')) &&
			node.children.length > 1
		) {
			gapHost = node
			gapCs = ncs
			break
		}
	}
	const gapStrips: Strip[] = []
	const isFlex =
		gapCs.display.includes('flex') || gapCs.display.includes('grid')
	if (isFlex) {
		// Laid-out children only: a hidden form input or an absolute layer is not in the row.
		const kids = Array.from(gapHost.children)
			.filter((k) => !/absolute|fixed/.test(getComputedStyle(k).position))
			.map((k) => k.getBoundingClientRect())
			.filter((k) => k.width > 0 && k.height > 0)
		for (let i = 0; i < kids.length - 1; i++) {
			const a = kids[i]!
			const b = kids[i + 1]!
			const hGap = b.left - a.right
			const vGap = b.top - a.bottom
			if (hGap > 1)
				gapStrips.push({
					left: a.right - origin.x,
					top: Math.min(a.top, b.top) - origin.y,
					width: hGap,
					height: Math.max(a.height, b.height),
					label: String(Math.round(hGap)),
				})
			else if (vGap > 1)
				gapStrips.push({
					left: Math.min(a.left, b.left) - origin.x,
					top: a.bottom - origin.y,
					width: Math.max(a.width, b.width),
					height: vGap,
					label: String(Math.round(vGap)),
				})
		}
	}

	const tag = el.tagName.toLowerCase()
	const slot = el.getAttribute('data-slot')
	const flexDir = cs.display.includes('flex')
		? ` ${cs.flexDirection.startsWith('column') ? 'col' : 'row'}`
		: ''
	const gapVal = Math.max(n(gapCs.columnGap), n(gapCs.rowGap))
	const textEl = wrapsText(part) ? part : wrapsText(el) ? el : null
	const tcs = textEl === el ? cs : textEl ? getComputedStyle(textEl) : null
	return {
		left,
		top,
		width,
		height,
		content: {
			left: left + pl,
			top: top + pt,
			width: Math.max(0, width - pl - pr),
			height: Math.max(0, height - pt - pb),
		},
		padStrips,
		gapStrips,
		anchor: slot ?? el.tagName,
		meta: `${slot ? `${tag} · ` : ''}${cs.display}${flexDir} · ${Math.round(width)} × ${Math.round(height)}`,
		padding: boxShorthand(pt, pr, pb, pl),
		margin: boxShorthand(mt, mr, mb, ml),
		gap: isFlex && gapVal > 0 ? `${Math.round(gapVal)}px` : null,
		font: tcs && {
			size: `${Math.round(parseFloat(tcs.fontSize))}px / ${
				tcs.lineHeight === 'normal'
					? 'normal'
					: `${Math.round(parseFloat(tcs.lineHeight))}px`
			}`,
			family: tcs.fontFamily.split(',')[0]!.replace(/["']/g, '').trim(),
			weight: weightOf(tcs),
			tracking:
				tcs.letterSpacing === 'normal' || tcs.letterSpacing === '0px'
					? '0'
					: tcs.letterSpacing,
			color: rgbToHex(tcs.color),
		},
	}
}

/** Is `el`, outside the stage, part of a popup this demo opened (labelled by or controlled from inside it)? */
function ownedPopup(el: Element, content: Element) {
	const popup = el.closest('[role="menu"],[role="listbox"]')
	if (!popup) return false
	const labelId = popup.getAttribute('aria-labelledby')
	const label = labelId && document.getElementById(labelId)
	if (label && content.contains(label)) return true
	return (
		!!popup.id &&
		!!content.querySelector(`[aria-controls="${CSS.escape(popup.id)}"]`)
	)
}

/** The inspector over `frame`, measuring what is inside `content` (the stage). */
export function InspectOverlay(props: {
	frame: HTMLElement
	content: HTMLElement
}) {
	const [size, setSize] = createSignal({ w: 0, h: 0 })
	const [capture, setCapture] = createSignal<Box>()
	const [comp, setComp] = createSignal<Box>()
	const [target, setTarget] = createSignal<Target>()
	let raf = 0
	let lastEl: HTMLElement | undefined
	let lastPart: HTMLElement | undefined

	const origin = () => {
		const f = props.frame.getBoundingClientRect()
		return {
			x: f.left + props.frame.clientLeft,
			y: f.top + props.frame.clientTop,
		}
	}
	const rel = (r: DOMRect, o: { x: number; y: number }): Box => ({
		left: r.left - o.x,
		top: r.top - o.y,
		width: r.width,
		height: r.height,
	})
	const remeasure = () => {
		if (lastEl?.isConnected) {
			const part =
				lastPart?.isConnected && lastEl.contains(lastPart) ? lastPart : lastEl
			setTarget(measure(lastEl, part, origin()))
		}
	}

	onSettled(() => {
		const frame = props.frame
		const content = props.content
		const layout = () => {
			const o = origin()
			setSize({ w: frame.clientWidth, h: frame.clientHeight })
			const c = content.getBoundingClientRect()
			setCapture(rel(c, o))
			// The demo (the stage's first child) is the rulers' 0,0.
			const demo = content.firstElementChild
			setComp(rel(demo ? demo.getBoundingClientRect() : c, o))
			requestAnimationFrame(remeasure)
		}
		layout()
		const ro = new ResizeObserver(layout)
		ro.observe(frame)
		ro.observe(content)
		if (content.firstElementChild) ro.observe(content.firstElementChild)
		return () => {
			ro.disconnect()
			cancelAnimationFrame(raf)
		}
	})

	const compute = (x: number, y: number) => {
		const content = props.content
		// The deepest element under the pointer that belongs to the demo;
		// degenerate boxes (trim sizers) fall through to the next one.
		const el = document.elementsFromPoint(x, y).find((e) => {
			if (e.closest('[data-inspect-ui]')) return false
			if (!(content.contains(e) && e !== content) && !ownedPopup(e, content))
				return false
			const r = e.getBoundingClientRect()
			return r.width >= 1 && r.height >= 1
		})
		if (!el) {
			lastEl = lastPart = undefined
			setTarget(undefined)
			return
		}
		lastEl = snapToControl(el, content)
		lastPart = el as HTMLElement
		setTarget(measure(lastEl, lastPart, origin()))
	}

	const onMove = (e: MouseEvent) => {
		const { clientX, clientY } = e
		cancelAnimationFrame(raf)
		raf = requestAnimationFrame(() => compute(clientX, clientY))
	}
	const clear = () => {
		cancelAnimationFrame(raf)
		lastEl = lastPart = undefined
		setTarget(undefined)
	}

	// Ticks every 8px from the demo's 0,0; numbers every 32px inside the demo,
	// faint ticks without numbers over the stage around it.
	const ticks = (origin: number, extent: number, total: number) => {
		const out: {
			pos: number
			value: number
			inComp: boolean
			labeled: boolean
		}[] = []
		if (total <= 0) return out
		for (
			let k = Math.ceil(-origin / STEP);
			k <= Math.floor((total - origin) / STEP);
			k++
		) {
			const value = k * STEP
			const inComp = value >= 0 && value <= extent + 0.5
			out.push({
				pos: origin + value,
				value,
				inComp,
				labeled: inComp && value % LABEL_STEP === 0,
			})
		}
		return out
	}
	const capTop = () => capture()?.top ?? 0
	const capLeft = () => capture()?.left ?? 0
	const xTicks = createMemo(() =>
		ticks(comp()?.left ?? 0, comp()?.width ?? 0, size().w).filter(
			(t) => t.pos >= capLeft() + RULER_LEFT,
		),
	)
	const yTicks = createMemo(() =>
		ticks(comp()?.top ?? 0, comp()?.height ?? 0, size().h).filter(
			(t) => t.pos >= capTop() + RULER_TOP,
		),
	)
	const tickOpacity = (t: { inComp: boolean; labeled: boolean }) =>
		t.inComp ? (t.labeled ? 0.9 : 0.45) : 0.16
	const tip = tooltipStyle()
	// The readout sits 8px above the target, or below it when the frame's top is too close.
	const readoutAt = (t: Target) => {
		const x = Math.min(Math.max(t.left + t.width / 2, 120), size().w - 120)
		// Above it, as FF's tooltip opens, unless the viewport's top is too close.
		return props.frame.getBoundingClientRect().top + t.top > 160
			? s.at(x, t.top - 8, 'translate(-50%, -100%)')
			: s.at(x, t.top + t.height + 8, 'translate(-50%, 0)')
	}

	return (
		<>
			<div data-inspect-ui="" {...stylex.props(s.layer, s.rulers)}>
				<div {...stylex.props(s.slideDown)}>
					<svg
						width={size().w}
						height={RULER_TOP}
						{...stylex.props(s.svg, s.pos(0, capTop(), size().w, RULER_TOP))}
					>
						<Show when={target()}>
							{(t) => {
								const start = () => Math.max(t().left, capLeft() + RULER_LEFT)
								return (
									<rect
										x={start()}
										y={0}
										width={Math.max(0, t().left + t().width - start())}
										height={RULER_TOP}
										fill="currentColor"
										fill-opacity={BAND_OPACITY}
									/>
								)
							}}
						</Show>
						<For each={xTicks()} keyed={false}>
							{(t) => (
								<>
									<line
										x1={t().pos}
										y1={-6}
										x2={t().pos}
										y2={6}
										stroke="currentColor"
										stroke-width={1}
										opacity={tickOpacity(t())}
									/>
									<Show when={t().labeled}>
										<text
											x={t().pos}
											y={16}
											font-size="9"
											fill="currentColor"
											font-family="monospace"
											text-anchor="middle"
										>
											{t().value}
										</text>
									</Show>
								</>
							)}
						</For>
					</svg>
				</div>
				<div {...stylex.props(s.slideRight)}>
					<svg
						width={RULER_LEFT}
						height={size().h}
						{...stylex.props(s.svg, s.pos(capLeft(), 0, RULER_LEFT, size().h))}
					>
						<Show when={target()}>
							{(t) => {
								const start = () => Math.max(t().top, capTop() + RULER_TOP)
								return (
									<rect
										x={0}
										y={start()}
										width={RULER_LEFT}
										height={Math.max(0, t().top + t().height - start())}
										fill="currentColor"
										fill-opacity={BAND_OPACITY}
									/>
								)
							}}
						</Show>
						<For each={yTicks()} keyed={false}>
							{(t) => (
								<>
									<line
										x1={0}
										y1={t().pos}
										x2={6}
										y2={t().pos}
										stroke="currentColor"
										stroke-width={1}
										opacity={tickOpacity(t())}
									/>
									<Show when={t().labeled}>
										<text
											x={16}
											y={t().pos}
											font-size="9"
											fill="currentColor"
											font-family="monospace"
											text-anchor="middle"
											dominant-baseline="middle"
											transform={`rotate(-90 16 ${t().pos})`}
										>
											{t().value}
										</text>
									</Show>
								</>
							)}
						</For>
					</svg>
				</div>
			</div>
			<div data-inspect-ui="" {...stylex.props(s.layer, s.cross)}>
				<Show when={capture()}>
					{(c) => (
						<div
							{...stylex.props(
								s.capture,
								s.pos(c().left, c().top, c().width, c().height),
							)}
							onMouseMove={onMove}
							onMouseLeave={clear}
						/>
					)}
				</Show>
				<Show when={target()}>
					{(t) => (
						<>
							<div
								{...stylex.props(
									s.box,
									s.fill,
									s.pos(
										t().content.left,
										t().content.top,
										t().content.width,
										t().content.height,
									),
								)}
							/>
							<For each={t().padStrips} keyed={false}>
								{(p) => (
									<div
										{...stylex.props(
											s.strip,
											s.pos(p().left, p().top, p().width, p().height),
										)}
									>
										<span {...stylex.props(s.stripLabel)}>{p().label}</span>
									</div>
								)}
							</For>
							<For each={t().gapStrips} keyed={false}>
								{(g) => (
									<div
										{...stylex.props(
											s.strip,
											s.gapStrip,
											s.pos(g().left, g().top, g().width, g().height),
										)}
									>
										<span {...stylex.props(s.stripLabel)}>{g().label}</span>
									</div>
								)}
							</For>
							<For each={[t().left, t().left + t().width]} keyed={false}>
								{(x) => (
									<div {...stylex.props(s.guide, s.pos(x(), 0, 1, size().h))} />
								)}
							</For>
							<For each={[t().top, t().top + t().height]} keyed={false}>
								{(y) => (
									<div {...stylex.props(s.guide, s.pos(0, y(), size().w, 1))} />
								)}
							</For>
						</>
					)}
				</Show>
			</div>
			<div data-inspect-ui="" {...stylex.props(s.readoutLayer)}>
				<Show when={target()}>
					{(t) => {
						const look = () => tip.content(s.readout, readoutAt(t()))
						return (
							<div role="status" class={look().class} style={look().style}>
								<div {...stylex.props(s.strong)}>{t().anchor}</div>
								<div>{t().meta}</div>
								<div>
									padding {t().padding} · margin {t().margin}
								</div>
								<Show when={t().gap}>{(gap) => <div>gap {gap()}</div>}</Show>
								<Show when={t().font}>
									{(f) => (
										<>
											<div>font {f().size}</div>
											<div>
												{f().family} · {f().weight}
											</div>
											<div>
												tracking {f().tracking} · {f().color}
											</div>
										</>
									)}
								</Show>
							</div>
						)
					}}
				</Show>
			</div>
		</>
	)
}
