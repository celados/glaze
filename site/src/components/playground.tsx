import { IconSearch, IconShuffle, IconX } from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import { Select, SelectContent, SelectItem } from '@celados/glaze/select'
import {
	fluidHoverHighlight,
	fluidHoverList,
} from '@celados/glaze/stylex/fluid-hover'
import { kbd } from '@celados/glaze/stylex/kbd'
import { selectStyle } from '@celados/glaze/stylex/select'
import { switchStyle } from '@celados/glaze/stylex/switch'
import { brand, colors, font, shape, size } from '@celados/glaze/tokens.stylex'
import { dynamic, Portal } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { SelectTrigger, SelectValue } from '@ui-sdk/solid/select'
import { formatShortcut, useShortcutHint } from '@ui-sdk/solid/shortcuts'
import { Switch as SdkSwitch, SwitchThumb } from '@ui-sdk/solid/switch'
import {
	createMemo,
	createSignal,
	For,
	onSettled,
	Show,
	useContext,
} from 'solid-js'

import type {
	Example,
	Playground,
	PlaygroundControl,
	PlaygroundValues,
} from '../content/types'

import { SettingsContext } from '../lib/settings-context'
import { rowMarker } from '../styles/markers.stylex'
import { Preview } from './preview'

const canHover = '@media (hover: hover) and (pointer: fine)'
const coarse = '@media (pointer: coarse)'

// FF's PlaygroundLayout and PlaygroundPanel (lib/docs/playground.tsx): the
// preview in the column; the controls in a panel headed "Playground variant"
// with a shuffle button, a hairline, the search where the playground asks for it, then one row
// per control under one fluid hover.
const s = stylex.create({
	layout: { display: 'flex', flexDirection: 'column', gap: 16 },
	// In the right panel, a clear break from the settings above.
	panel: { width: '100%', paddingTop: 32 },
	inline: { paddingTop: 0, marginInline: -8, width: 'auto' },
	head: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		height: 32,
		paddingLeft: 8,
	},
	title: {
		margin: 0,
		color: colors.foreground,
		fontSize: size.caption,
		lineHeight: size.captionLine,
		fontWeight: 'normal',
	},
	shuffle: {
		display: 'flex',
		alignItems: 'center',
		gap: 6,
		height: 28,
		marginRight: 2,
		paddingInline: 6,
		borderWidth: 0,
		borderRadius: shape.input,
		cursor: 'pointer',
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
		},
		transitionProperty: 'color, background-color',
		transitionDuration: '80ms',
	},
	key: { display: { default: 'inline-flex', [coarse]: 'none' } },
	hairline: {
		height: 1,
		flexShrink: 0,
		marginInline: 8,
		marginBottom: 4,
		backgroundColor: colors.border,
	},
	// FF's search row: the list's own height and inset, the icon over the
	// labels' left edge, the clear button under the chevrons.
	search: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		height: 32,
		paddingLeft: 8,
		paddingRight: 2,
		color: {
			default: colors.mutedForeground,
			':focus-within': colors.foreground,
		},
	},
	searchIcon: {
		flexShrink: 0,
		transitionProperty: 'color',
		transitionDuration: '80ms',
	},
	searchInput: {
		height: '100%',
		minWidth: 0,
		flexGrow: 1,
		margin: 0,
		padding: 0,
		borderWidth: 0,
		outline: 'none',
		backgroundColor: 'transparent',
		color: colors.foreground,
		fontFamily: 'inherit',
		// 16px on touch: under it iOS zooms the page on focus.
		fontSize: { default: size.body, [coarse]: 16 },
		lineHeight: size.bodyLine,
		'::placeholder': { color: colors.mutedForeground },
	},
	searchKey: {
		marginRight: 8,
		flexShrink: 0,
		display: { default: 'inline-flex', [coarse]: 'none' },
	},
	clear: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		flexShrink: 0,
		width: 28,
		height: 28,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.input,
		cursor: 'pointer',
		outline: 'none',
		color: {
			default: colors.mutedForeground,
			':hover': { default: null, [canHover]: colors.foreground },
		},
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
		},
		boxShadow: {
			default: null,
			':focus-visible': `0 0 0 1px ${brand.focusRing}`,
		},
		transitionProperty: 'color, background-color',
		transitionDuration: '80ms',
	},
	empty: {
		margin: 0,
		paddingInline: 8,
		paddingBlock: 8,
		color: colors.mutedForeground,
		fontSize: size.body,
		lineHeight: size.bodyLine,
	},
	list: { display: 'flex', flexDirection: 'column' },
	row: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 12,
		minWidth: 0,
		paddingLeft: 8,
	},
	// FF's PlayField `disabled`: the row fades and takes no input.
	disabled: { opacity: 0.4, pointerEvents: 'none' },
	label: {
		flexShrink: 0,
		whiteSpace: 'nowrap',
		color: colors.mutedForeground,
		fontSize: size.body,
		lineHeight: size.bodyLine,
	},
	trigger: {
		zIndex: 1,
		minWidth: 0,
		width: 'auto',
		paddingInline: 8,
		fontSize: size.body,
		backgroundColor: {
			default: 'transparent',
			':is([data-open])': colors.active,
		},
	},
	value: { color: colors.foreground, whiteSpace: 'nowrap' },
	// FF's PlayText: a borderless field matching the select rows, the value at
	// its end.
	text: {
		width: 124,
		height: 28,
		boxSizing: 'border-box',
		margin: 0,
		paddingInline: 8,
		paddingBlock: 0,
		borderWidth: 0,
		borderRadius: 6,
		outline: 'none',
		textAlign: 'right',
		fontFamily: 'inherit',
		fontSize: { default: size.body, [coarse]: 16 },
		lineHeight: size.bodyLine,
		color: colors.foreground,
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
			':focus': colors.hover,
		},
		boxShadow: {
			default: null,
			':focus-visible': `0 0 0 1px ${brand.focusRing}`,
		},
		transitionProperty: 'background-color',
		transitionDuration: '80ms',
	},
	// FF's PLAY_SWITCH: the switch reversed into a settings row, label left.
	switchRow: {
		zIndex: 1,
		width: '100%',
		minHeight: 28,
		flexDirection: 'row-reverse',
		justifyContent: 'space-between',
		paddingInline: 8,
		boxSizing: 'border-box',
	},
	switchLabel: { lineHeight: size.bodyLine },
	highlight: { borderRadius: shape.input },
	// FF's PlaySection and PlayDivider: a group's title, and the rule before it.
	section: {
		paddingInline: 8,
		paddingTop: 8,
		paddingBottom: 4,
		color: colors.foreground,
		fontSize: size.body,
		lineHeight: size.bodyLine,
		fontVariationSettings: font.semibold,
	},
	divider: {
		height: 1,
		flexShrink: 0,
		marginBlock: 8,
		marginInline: 8,
		backgroundColor: colors.border,
	},
})

const ESCAPES: Record<string, string> = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
}

/** The written code as plain text in the Code tab (FF's, until its colors land). */
const plain = (source: string) =>
	`<pre><code>${source.replace(/[&<>]/g, (c) => ESCAPES[c]!)}</code></pre>`

const pick = <T,>(list: readonly T[]): T =>
	list[Math.floor(Math.random() * list.length)]!

/** Keys pressed here belong to a field or an open list, never to the shuffle. */
const KEY_OWNERS =
	'input, textarea, [contenteditable="true"], [data-keyboard-scope], [role=listbox], [role=menu], [role=dialog], [role=combobox], [role=option]'

/** One stop of the panel's fluid hover (FF's `play-row`). */
const ROW = 'data-play-row'

const look = selectStyle({ variant: 'borderless' })

/** The text a control is found by: its label and what it shows. */
function controlText(control: PlaygroundControl, value: string | boolean) {
	if ('options' in control) {
		const option = control.options.find((o) => o.value === value)
		const shown = !option
			? ''
			: 'keys' in option
				? formatShortcut(option.keys)
				: option.label
		return `${control.label} ${shown}`
	}
	if ('text' in control) return `${control.label} ${String(value)}`
	return control.label
}

function ControlRow(props: {
	control: PlaygroundControl
	value: string | boolean
	disabled: boolean
	onChange: (value: string | boolean) => void
}) {
	const row = { [ROW]: '' }
	const off = () => (props.disabled ? { 'data-disabled': '' } : {})
	// A shortcut option reads for the platform as KeyCaps does: UI SDK's hint
	// keeps the server's platform on the first render, so hydration matches.
	const mod = useShortcutHint('mod')
	const apple = () => mod.text().includes('⌘')
	return (
		<Show
			when={'options' in props.control && props.control}
			fallback={
				<Show
					when={'text' in props.control}
					fallback={
						<label
							{...row}
							{...off()}
							// A disabled switch takes the library's own disabled look (FF's).
							{...switchStyle().row(rowMarker, s.switchRow)}
						>
							<SdkSwitch
								checked={props.value === true}
								disabled={props.disabled}
								onCheckedChange={(checked) => props.onChange(checked)}
								{...switchStyle().track()}
							>
								<SwitchThumb {...switchStyle().thumb()} />
							</SdkSwitch>
							<span {...switchStyle().label(s.switchLabel)}>
								{props.control.label}
							</span>
						</label>
					}
				>
					<label {...stylex.attrs(s.row, props.disabled && s.disabled)}>
						<span {...stylex.attrs(s.label)}>{props.control.label}</span>
						<input
							type="text"
							value={String(props.value)}
							disabled={props.disabled}
							autocomplete="off"
							spellcheck="false"
							onInput={(event) => props.onChange(event.currentTarget.value)}
							{...stylex.attrs(s.text)}
						/>
					</label>
				</Show>
			}
		>
			{(select) => {
				const items = () =>
					select().options.map((option) => ({
						value: option.value,
						label:
							'keys' in option
								? formatShortcut(option.keys, apple())
								: option.label,
					}))
				return (
					<div {...stylex.attrs(s.row, props.disabled && s.disabled)}>
						<span {...stylex.attrs(s.label)}>{select().label}</span>
						<Select<string>
							items={items()}
							value={String(props.value)}
							disabled={props.disabled}
							onValueChange={(next) => next && props.onChange(next)}
						>
							<SelectTrigger
								aria-label={select().label}
								{...row}
								{...off()}
								{...look.trigger(rowMarker, s.trigger)}
							>
								<SelectValue {...stylex.attrs(s.value)} />
								<svg
									width="16"
									height="16"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="2"
									stroke-linecap="round"
									stroke-linejoin="round"
									aria-hidden="true"
									{...look.chevron()}
								>
									<path d="M6 9l6 6 6-6" />
								</svg>
							</SelectTrigger>
							<SelectContent align="end">
								<For each={items()}>
									{(option) => (
										<SelectItem value={option.value} label={option.label} />
									)}
								</For>
							</SelectContent>
						</Select>
					</div>
				)
			}}
		</Show>
	)
}

/**
 * FF's PlaygroundPanel: "Playground variant", Shuffle (X), a search over the
 * controls where the playground asks for it ("/"), the control rows in their groups.
 */
function Controls(props: {
	controls: readonly PlaygroundControl[]
	values: PlaygroundValues
	set: (key: string, value: string | boolean) => void
	shuffle: () => void
	inline: boolean
	search: boolean
}) {
	const [query, setQuery] = createSignal('')
	let search: HTMLInputElement | undefined
	const searchable = () => props.search
	const shown = (control: PlaygroundControl) =>
		control.shows?.(props.values) ?? props.values[control.key] ?? false
	// Each control's group: the title it sits under, and where the group opens.
	const groups = createMemo(() => {
		let title = ''
		let group = 0
		return props.controls.map((control, index) => {
			if (control.section !== undefined && index > 0) group++
			if (control.section !== undefined)
				title = control.section === true ? '' : control.section
			return { title, group }
		})
	})
	// FF's filter: a control shows when its label, its value or its group's
	// title holds the query.
	const visible = createMemo(() => {
		const q = query().trim().toLowerCase()
		return props.controls.map(
			(control, index) =>
				!q ||
				groups()[index]!.title.toLowerCase().includes(q) ||
				controlText(control, shown(control)).toLowerCase().includes(q),
		)
	})
	const firstOfGroup = (index: number) => {
		const { group } = groups()[index]!
		return visible().findIndex((on, i) => on && groups()[i]!.group === group)
	}
	const anyBefore = (index: number) => visible().slice(0, index).some(Boolean)
	onSettled(() => {
		// "/" puts the cursor in the search, where there is one on show.
		const onKey = (event: KeyboardEvent) => {
			if (event.key !== '/' || !search || !search.offsetParent) return
			if (event.defaultPrevented || event.metaKey || event.ctrlKey) return
			if (event.target instanceof Element && event.target.closest(KEY_OWNERS))
				return
			event.preventDefault()
			search.focus()
			search.select()
		}
		window.addEventListener('keydown', onKey)
		return () => window.removeEventListener('keydown', onKey)
	})
	return (
		<section
			aria-label="Playground controls"
			{...stylex.attrs(s.panel, props.inline && s.inline)}
		>
			<div {...stylex.attrs(s.head)}>
				<h2 {...stylex.attrs(s.title)}>Playground variant</h2>
				<button
					type="button"
					aria-label="Shuffle the playground"
					aria-keyshortcuts="X"
					onClick={() => props.shuffle()}
					{...stylex.attrs(s.shuffle)}
				>
					<kbd aria-hidden="true" {...kbd(s.key)}>
						X
					</kbd>
					<IconShuffle size={16} stroke-width={1.5} />
				</button>
			</div>
			<div aria-hidden="true" {...stylex.attrs(s.hairline)} />
			<Show when={searchable()}>
				<div {...stylex.attrs(s.search)}>
					<IconSearch
						size={16}
						stroke-width={1.5}
						aria-hidden="true"
						{...stylex.attrs(s.searchIcon)}
					/>
					<input
						ref={(el) => (search = el)}
						type="text"
						inputmode="search"
						enterkeyhint="search"
						autocomplete="off"
						spellcheck="false"
						aria-keyshortcuts="/"
						aria-label="Search the playground's options"
						placeholder="Search"
						value={query()}
						onInput={(event) => setQuery(event.currentTarget.value)}
						onKeyDown={(event) => {
							// Esc empties the field first.
							if (event.key !== 'Escape' || !query()) return
							event.preventDefault()
							event.stopPropagation()
							setQuery('')
						}}
						{...stylex.attrs(s.searchInput)}
					/>
					<Show
						when={query()}
						fallback={
							<kbd aria-hidden="true" {...kbd(s.searchKey)}>
								/
							</kbd>
						}
					>
						<button
							type="button"
							aria-label="Clear the search"
							onClick={() => {
								setQuery('')
								search?.focus()
							}}
							{...stylex.attrs(s.clear)}
						>
							<IconX size={16} stroke-width={1.5} />
						</button>
					</Show>
				</div>
			</Show>
			<div
				ref={motion((list) =>
					attachFluidHover(list, {
						nearest: true,
						rows: `[${ROW}]`,
						highlight: fluidHoverHighlight(s.highlight),
					}),
				)}
				{...fluidHoverList(s.list)}
			>
				<For each={props.controls}>
					{(control, index) => (
						<Show when={visible()[index()]}>
							<Show when={firstOfGroup(index()) === index()}>
								<Show when={anyBefore(index())}>
									<div aria-hidden="true" {...stylex.attrs(s.divider)} />
								</Show>
								<Show when={groups()[index()]!.title}>
									{(title) => <div {...stylex.attrs(s.section)}>{title()}</div>}
								</Show>
							</Show>
							<ControlRow
								control={control}
								value={shown(control)}
								disabled={control.disabled?.(props.values) ?? false}
								onChange={(value) => props.set(control.key, value)}
							/>
						</Show>
					)}
				</For>
				<Show when={searchable() && !visible().some(Boolean)}>
					<p role="status" {...stylex.attrs(s.empty)}>
						No option matches.
					</p>
				</Show>
			</div>
		</section>
	)
}

/**
 * FF's Playground section: the demo in FF's frame, its code written from the
 * controls' values; the controls in the right panel from 1280px while the
 * playground is on screen, under the frame below that. X shuffles them.
 */
export function PlaygroundView(props: { playground: Playground }) {
	const settings = useContext(SettingsContext).settings
	const [stored, setStored] = createSignal<PlaygroundValues>(() => ({
		...props.playground.initial,
	}))
	// A control tied to a site setting follows it until the reader picks.
	const values = createMemo(() => {
		const next = { ...stored() }
		for (const control of props.playground.controls)
			if (control.setting && next[control.key] === undefined)
				next[control.key] = settings()[control.setting]
		return next
	})
	// What the demo measured or holds, for the code (see `Playground`).
	const [reported, setReported] = createSignal<PlaygroundValues>({})
	const report = (next: PlaygroundValues) =>
		setReported((prev) => ({ ...prev, ...next }))
	const Demo = dynamic(() => props.playground.Component)
	const example: Example = {
		Component: () => <Demo values={values()} report={report} />,
		get code() {
			const source = props.playground.code({ ...reported(), ...values() })
			return { source, html: plain(source) }
		},
		get replay() {
			const replay = props.playground.replay
			return typeof replay === 'function' ? replay(values()) : replay
		},
		get stage() {
			return props.playground.stage
		},
	}
	const set = (key: string, value: string | boolean) =>
		setStored((prev) => ({ ...prev, [key]: value }))
	const shuffle = () =>
		setStored((prev) => ({
			...prev,
			...(props.playground.shuffle?.() ??
				Object.fromEntries(
					props.playground.controls
						.filter((control) => !('text' in control))
						.map((control) => [
							control.key,
							'options' in control
								? pick(control.options).value
								: Math.random() > 0.4,
						]),
				)),
		}))
	// Controls render after hydration (the server knows no width): in the
	// panel's slot from 1280px, inline below that.
	const [mounted, setMounted] = createSignal(false)
	const [wide, setWide] = createSignal(false)
	const [inView, setInView] = createSignal(true)
	const [rail, setRail] = createSignal<HTMLElement>()
	let root!: HTMLDivElement
	onSettled(() => {
		const query = window.matchMedia('(min-width: 1280px)')
		const sync = () => setWide(query.matches)
		sync()
		query.addEventListener('change', sync)
		setRail(
			document.querySelector<HTMLElement>('[data-playground-rail]') ??
				undefined,
		)
		const observer = new IntersectionObserver(
			([entry]) => setInView(entry!.isIntersecting),
			{ rootMargin: '0px 0px -20% 0px' },
		)
		observer.observe(root)
		const onKey = (event: KeyboardEvent) => {
			if (event.key !== 'x' && event.key !== 'X') return
			if (event.defaultPrevented || event.metaKey || event.ctrlKey) return
			if (event.altKey) return
			if (event.target instanceof Element && event.target.closest(KEY_OWNERS))
				return
			event.preventDefault()
			shuffle()
		}
		window.addEventListener('keydown', onKey)
		setMounted(true)
		return () => {
			query.removeEventListener('change', sync)
			observer.disconnect()
			window.removeEventListener('keydown', onKey)
		}
	})
	const controls = (inline: boolean) => (
		<Controls
			controls={props.playground.controls}
			values={values()}
			set={set}
			shuffle={shuffle}
			inline={inline}
			search={props.playground.search === true}
		/>
	)
	return (
		<div ref={(el) => (root = el)} {...stylex.attrs(s.layout)}>
			<Preview example={example} />
			<Show when={mounted()}>
				<Show when={wide() && rail()} fallback={controls(true)}>
					{(node) => (
						<Show when={inView()}>
							<Portal mount={node()}>{controls(false)}</Portal>
						</Show>
					)}
				</Show>
			</Show>
		</div>
	)
}
