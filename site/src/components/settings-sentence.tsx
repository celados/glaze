import type { JSX } from '@solidjs/web'
import type { StyleXStyles } from '@stylexjs/stylex'

import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import { Select, SelectContent, SelectItem } from '@celados/glaze/select'
import { fluidSpring } from '@celados/glaze/springs'
import {
	fluidHoverHighlight,
	fluidHoverIndex,
	fluidHoverList,
} from '@celados/glaze/stylex/fluid-hover'
import { kbd } from '@celados/glaze/stylex/kbd'
import { selectStyle } from '@celados/glaze/stylex/select'
import { brand, colors, font, shape, size } from '@celados/glaze/tokens.stylex'
import { brands, grays } from '@celados/glaze/tokens/catalog'
import { Tooltip, TooltipContent, TooltipTrigger } from '@celados/glaze/tooltip'
import * as stylex from '@stylexjs/stylex'
import { SelectTrigger, SelectValue } from '@ui-sdk/solid/select'
import { animate } from 'motion'
import {
	createSignal,
	For,
	onSettled,
	Show,
	untrack,
	useContext,
} from 'solid-js'

import { DEFAULT_SETTINGS, type Settings } from '../../gateway/src/settings'
import { SETTING_ROWS, valueLabel } from '../lib/setting-rows'
import { SettingsContext } from '../lib/settings-context'
import { CopyPromptButton } from './copy-prompt'

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 8 },
	// A div, not a p: the selects bring their own elements. 28px lines hold
	// the 24px word fills 4px apart.
	sentence: {
		position: 'relative',
		margin: 0,
		color: colors.mutedForeground,
		fontSize: size.body,
		lineHeight: '28px',
	},
	// The right panel starts the text 8px in, under its group label.
	inset: { paddingInline: 8 },
	plain: { position: 'relative', display: 'inline-block' },
	// A value: the fill reaches 4px past the text, but the text keeps close to
	// a plain space from its neighbors.
	word: {
		position: 'relative',
		display: 'inline-flex',
		verticalAlign: 'baseline',
		marginInline: -2,
		fontVariationSettings: font.normal,
	},
	// Heavier once it differs from what a first visit sees.
	changed: { fontVariationSettings: font.semibold },
	// One line of the sentence tall, 4px of fill either side of the text, no
	// chevron. The fill on hover is the sentence's fluid hover, so the
	// trigger's own goes; it stays at the pressed step while its list is open.
	trigger: {
		zIndex: 1,
		height: 24,
		minWidth: 0,
		width: 'auto',
		gap: 4,
		paddingInline: 4,
		fontSize: size.body,
		fontVariationSettings: 'inherit',
		backgroundColor: {
			default: 'transparent',
			':is([data-open])': colors.active,
		},
	},
	value: {
		display: 'flex',
		alignItems: 'center',
		gap: 4,
		whiteSpace: 'nowrap',
		color: colors.foreground,
	},
	// The words read in lowercase; the lists keep their capitals.
	lower: { textTransform: 'lowercase' },
	// The color first, as a small dot, then its name.
	dot: {
		flexShrink: 0,
		width: 10,
		height: 10,
		borderRadius: '50%',
		boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${colors.foreground} 8%, transparent)`,
	},
	brandDot: { backgroundColor: brand.accent },
	grayDot: { backgroundColor: colors.mutedForeground },
	swatch: {
		width: 16,
		height: 16,
		borderRadius: shape.small,
		boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${colors.foreground} 8%, transparent)`,
	},
	// The key sits in the trigger after the value, so it reads as part of the
	// control and the hover fill takes it in. Touch screens drop it: there is
	// no keyboard to press it on.
	key: {
		display: { default: 'inline-flex', '@media (pointer: coarse)': 'none' },
		fontVariationSettings: font.normal,
		textTransform: 'none',
	},
	highlight: { borderRadius: shape.input },
	// 24px under the sentence (the column's 8 and these 16; FF keeps an empty
	// contrast note's gap there), as far as the sentence sits under the
	// heading; then 16px on to the credit.
	copy: { width: '100%', marginTop: 16 },
	withCredit: { marginBottom: 8 },
})

const look = selectStyle({ variant: 'borderless' })

type Key = keyof Settings

/** A color's dot or square, under that theme's own bundle. */
function swatchStyles(
	kind: 'brand' | 'gray',
	value: string,
	mode: Settings['mode'],
	box: StyleXStyles,
) {
	return kind === 'brand'
		? [...brands[value as Settings['brand']][mode], box, s.brandDot]
		: [...grays[value as Settings['gray']][mode], box, s.grayDot]
}

/** Plain words of the sentence, each its own box so it can slide. */
function Text(props: { id: string; children: string }) {
	return (
		<For each={props.children.split(' ')}>
			{(word, i) => (
				<>
					{i() > 0 ? ' ' : ''}
					<span data-flip={`${props.id}.${i()}`} {...stylex.props(s.plain)}>
						{word}
					</span>
				</>
			)}
		</For>
	)
}

/**
 * A value of the sentence (FF's Word): its select, named by its tooltip (the
 * setting's name), the value as a word and the key that cycles it after it.
 */
function Word(props: {
	setting: Key
	index: number
	lowercase?: boolean
	menuOpen: boolean
	onOpenChange: (open: boolean) => void
}) {
	const { settings, set } = useContext(SettingsContext)
	// A word names one setting for its lifetime.
	const key = untrack(() => props.setting)
	const row = SETTING_ROWS.find((candidate) => candidate.key === key)!
	const current = () => settings()[props.setting]
	const changed = () => current() !== DEFAULT_SETTINGS[props.setting]
	const items = row.values.map((value) => ({ value, label: valueLabel(value) }))
	return (
		<span
			data-flip={props.setting}
			data-flip-value={current()}
			data-changed={changed() ? '' : undefined}
			{...stylex.props(s.word, changed() && s.changed)}
		>
			<Select<string>
				items={items}
				value={current()}
				onValueChange={(next) =>
					next && set(props.setting, next as Settings[Key])
				}
				onOpenChange={(open) => props.onOpenChange(open)}
			>
				{/* A list open on a word has the pointer's attention. */}
				<Tooltip disabled={props.menuOpen}>
					<TooltipTrigger
						render={(tip) => (
							<SelectTrigger
								{...tip}
								aria-label={row.label}
								aria-keyshortcuts={row.shortcut}
								data-setting-trigger={props.setting}
								{...fluidHoverIndex(props.index)}
								{...look.trigger(s.trigger)}
							>
								<span {...stylex.props(s.value, props.lowercase && s.lower)}>
									<Show when={row.swatch}>
										{(kind) => (
											<span
												aria-hidden="true"
												{...stylex.props(
													...swatchStyles(
														kind(),
														current(),
														settings().mode,
														s.dot,
													),
												)}
											/>
										)}
									</Show>
									<SelectValue />
								</span>
								<kbd aria-hidden="true" data-shortcut {...kbd(s.key)}>
									{row.shortcut}
								</kbd>
							</SelectTrigger>
						)}
					/>
					<TooltipContent>{row.label}</TooltipContent>
				</Tooltip>
				<SelectContent align="start">
					<For each={row.values}>
						{(value) => (
							<SelectItem
								value={value}
								label={valueLabel(value)}
								icon={
									row.swatch
										? () => (
												<span
													{...stylex.props(
														...swatchStyles(
															row.swatch!,
															value,
															settings().mode,
															s.swatch,
														),
													)}
												/>
											)
										: undefined
								}
							/>
						)}
					</For>
				</SelectContent>
			</Select>
		</span>
	)
}

type Spot = {
	el: HTMLElement
	x: number
	y: number
	tx: number
	ty: number
	value: string | undefined
	changed: boolean
}

/**
 * Layout changes (FF's useSentenceFlip): a value of another length rewraps the
 * sentence. Every word is measured before and after and slides from where it
 * was on the moderate spring; the word whose value changed comes in through a
 * touch of blur. A MutationObserver catches the change whatever made it (a
 * pick, a shortcut key), before the browser paints it. Returns the cleanup.
 */
function attachSentenceFlip(root: HTMLElement) {
	const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
	const read = () => {
		const box = root.getBoundingClientRect()
		const spots = new Map<string, Spot>()
		for (const el of root.querySelectorAll<HTMLElement>('[data-flip]')) {
			const r = el.getBoundingClientRect()
			const t = getComputedStyle(el).transform
			const m = t && t !== 'none' ? new DOMMatrixReadOnly(t) : null
			const tx = m?.m41 ?? 0
			const ty = m?.m42 ?? 0
			spots.set(el.dataset.flip!, {
				el,
				tx,
				ty,
				x: r.left - box.left - tx,
				y: r.top - box.top - ty,
				value: el.dataset.flipValue,
				changed: el.dataset.changed !== undefined,
			})
		}
		return spots
	}
	let spots = read()
	const { duration, bounce } = fluidSpring.moderate
	const spring = { type: 'spring', duration, bounce } as const
	const fade = { duration, ease: 'linear' } as const
	const play = () => {
		const next = read()
		// Only a change of setting plays; anything else (a highlight, the key
		// caps) just remeasures.
		const settingChanged = [...next].some(([id, now]) => {
			const before = spots.get(id)
			return (
				!before || before.value !== now.value || before.changed !== now.changed
			)
		})
		if (settingChanged) {
			const still = reduced()
			for (const [id, now] of next) {
				const before = spots.get(id)
				if (!before) continue
				// From where it shows now (its old place plus any slide still
				// running) to where it sits.
				const dx = before.x + now.tx - now.x
				const dy = before.y + now.ty - now.y
				if (!still && (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5))
					void animate(now.el, { x: [dx, 0], y: [dy, 0] }, spring)
				if (before.value !== now.value)
					void animate(
						now.el,
						still
							? { opacity: [0, 1] }
							: { opacity: [0, 1], filter: ['blur(2px)', 'blur(0px)'] },
						fade,
					)
			}
		}
		spots = next
	}
	const mutations = new MutationObserver(play)
	mutations.observe(root, {
		subtree: true,
		childList: true,
		characterData: true,
		attributes: true,
		attributeFilter: ['data-flip-value', 'data-changed'],
	})
	// A wider or narrower panel rewraps without animating: just remeasure.
	const resize = new ResizeObserver(() => {
		spots = read()
	})
	resize.observe(root)
	return () => {
		mutations.disconnect()
		resize.disconnect()
	}
}

/**
 * The settings as one sentence (FF's SettingsSentence), word for word the
 * install prompt's first line (`settingsSentence` in lib/install-prompt.ts):
 * each value is a word that opens its list, with its key after it, under one
 * fluid hover. Then "Copy install prompt", and the credit when the host shows
 * it here. `inset` (the right panel) starts the text 8px in, under its group
 * label; the floating bar's menu starts it under its heading.
 */
export function SettingsSentence(props: {
	inset?: boolean
	credit?: JSX.Element
	/** The space above the sentence, which the host sets. */
	styles?: StyleXStyles
}) {
	// While a word's list is open the highlight stays out: the pointer crosses
	// the sentence on its way to the list.
	const [open, setOpen] = createSignal(0)
	const onOpenChange = (next: boolean) => setOpen((n) => n + (next ? 1 : -1))
	let root: HTMLDivElement | undefined
	onSettled(() => {
		if (root) return attachSentenceFlip(root)
	})
	const word = (key: Key, index: number, lowercase = true) => (
		<Word
			setting={key}
			index={index}
			lowercase={lowercase}
			menuOpen={open() > 0}
			onOpenChange={onOpenChange}
		/>
	)
	return (
		<div ref={(el) => (root = el)} {...stylex.props(s.column, props.styles)}>
			<div
				data-settings-sentence=""
				ref={motion((list) =>
					attachFluidHover(list, {
						axis: 'xy',
						highlight: fluidHoverHighlight(s.highlight),
						isItemDisabled: () => open() > 0,
					}),
				)}
				{...fluidHoverList(s.sentence, (props.inset ?? true) && s.inset)}
			>
				{/* Word for word the install prompt's first line: change one,
				    change the other. */}
				<Text id="a">Set up Glaze in a Solid app with a</Text> {word('mode', 0)}{' '}
				<Text id="b">theme,</Text> {word('brand', 1)}{' '}
				<Text id="c">accents,</Text> {word('gray', 2)}{' '}
				<Text id="d">grays,</Text> {word('shape', 3)}{' '}
				<Text id="e">corners at</Text> {word('size', 4)}{' '}
				<Text id="f">size and</Text> {word('scaling', 5, false)}{' '}
				<Text id="g">scaling.</Text>
			</div>
			<div data-flip="copy">
				<CopyPromptButton
					size="compact"
					styles={[s.copy, props.credit ? s.withCredit : null]}
				/>
			</div>
			<Show when={props.credit}>
				{(credit) => <div data-flip="credit">{credit()}</div>}
			</Show>
		</div>
	)
}
