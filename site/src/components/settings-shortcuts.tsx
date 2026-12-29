import { fluidSpring } from '@celados/glaze/springs'
import { kbdInverted } from '@celados/glaze/stylex/kbd'
import { colors, font, shape, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { animate } from 'motion'
import {
	createEffect,
	createSignal,
	onSettled,
	Show,
	useContext,
} from 'solid-js'

import type { Settings } from '../../gateway/src/settings'

import { SETTING_ROWS, valueLabel, type SettingRow } from '../lib/setting-rows'
import { SettingsContext } from '../lib/settings-context'

const TOAST_MS = 2000

const s = stylex.create({
	// FF's shortcut toast: the tooltip's inverted colors at control height,
	// the pressed key as an inverted cap, centered at the bottom.
	toast: {
		position: 'fixed',
		left: '50%',
		bottom: 24,
		zIndex: 60,
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		height: size.control,
		paddingInline: 12,
		borderRadius: shape.bg,
		backgroundColor: colors.foreground,
		color: colors.background,
		fontFamily: font.sans,
		fontSize: size.text,
		whiteSpace: 'nowrap',
		pointerEvents: 'none',
		translate: '-50% 8px',
		opacity: 0,
		transitionProperty: 'opacity, translate, scale',
		transitionDuration: {
			default: '120ms',
			'@media (prefers-reduced-motion: reduce)': '0s',
		},
		transitionTimingFunction: 'ease-out',
	},
	shown: { opacity: 1, translate: '-50% 0' },
	pressed: { scale: 0.95 },
	message: { textBoxTrim: 'trim-both', textBoxEdge: 'cap alphabetic' },
})

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Keys typed where they mean something else never change a setting. */
function ownsKeys(target: EventTarget | null): boolean {
	if (!(target instanceof Element)) return false
	if (target.closest('input, textarea, select, [contenteditable="true"]'))
		return true
	// A preview, a popup list, a menu or a dialog of a page keeps its keys; the
	// floating bar's settings menu does not.
	return !!target.closest(
		'[data-keyboard-scope], [role="listbox"], [role="menu"], [role="option"], [role="dialog"]:not([data-settings-scope])',
	)
}

/** Presses a key's cap the way FF's does: down to 0.85, back after 80ms. */
function pressCap(cap: HTMLElement) {
	if (reduced()) return
	const { type: _type, ...fast } = fluidSpring.fast
	void animate(cap, { scale: 0.85 }, { type: 'spring', ...fast })
	setTimeout(
		() => void animate(cap, { scale: 1 }, { type: 'spring', ...fast }),
		80,
	)
}

/**
 * The settings' keyboard shortcuts (one listener for the site): each word's
 * key steps its value (Shift steps back), skipped while typing in a field or
 * while a preview, popup or dialog has the keys. The change presses the key's
 * cap in every sentence showing it (the sentence animates its own rewrap), and
 * a toast names the new value. Mount once.
 */
export function SettingsShortcuts() {
	const { settings, set } = useContext(SettingsContext)
	const [toast, setToast] = createSignal<{
		key: string
		message: string
		press: number
	} | null>(null)
	const [visible, setVisible] = createSignal(false)
	const [pressed, setPressed] = createSignal(false)

	const step = (row: SettingRow, back: boolean) => {
		const values = row.values as readonly string[]
		const from = values.indexOf(settings()[row.key])
		const to = (from + (back ? -1 : 1) + values.length) % values.length
		set(row.key, values[to] as Settings[typeof row.key])
		// Only a key the shortcut acted on presses its caps, so a key typed in
		// a preview or a field never dips them.
		for (const cap of document.querySelectorAll<HTMLElement>(
			`[data-setting-trigger="${row.key}"] [data-shortcut]`,
		))
			pressCap(cap)
		const press = (toast()?.press ?? 0) + 1
		setToast({
			key: row.shortcut,
			message: `${row.label} set to ${valueLabel(values[to]!)}`,
			press,
		})
	}

	onSettled(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.metaKey || event.ctrlKey || event.altKey) return
			if (event.defaultPrevented || ownsKeys(event.target)) return
			const row = SETTING_ROWS.find(
				(candidate) =>
					candidate.shortcut.toLowerCase() === event.key.toLowerCase(),
			)
			if (!row) return
			event.preventDefault()
			step(row, event.shiftKey)
		}
		document.addEventListener('keydown', onKeyDown)
		return () => document.removeEventListener('keydown', onKeyDown)
	})

	// The toast stays 2s after the last press; a repeat press dips it.
	createEffect(
		() => toast()?.press,
		(press) => {
			if (!press) return
			setVisible(true)
			setPressed(press > 1)
			const release = setTimeout(() => setPressed(false), 80)
			const hide = setTimeout(() => setVisible(false), TOAST_MS)
			return () => {
				clearTimeout(release)
				clearTimeout(hide)
			}
		},
	)

	return (
		<div
			role="status"
			{...stylex.attrs(s.toast, visible() && s.shown, pressed() && s.pressed)}
		>
			{/* The last message stays while the toast fades out. */}
			<Show when={toast()}>
				{(last) => (
					<>
						<kbd aria-hidden="true" {...kbdInverted()}>
							{last().key}
						</kbd>
						<span {...stylex.attrs(s.message)}>{last().message}</span>
					</>
				)}
			</Show>
		</div>
	)
}
