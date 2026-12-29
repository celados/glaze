import type { JSX } from '@solidjs/web'

import { isServer } from '@solidjs/web'
import { formatShortcut } from '@ui-sdk/solid/shortcuts'
import {
	createContext,
	createSignal,
	For,
	isHydrating,
	omit,
	onSettled,
	useContext,
} from 'solid-js'

import type { StyleArg } from '../stylex/compose'

import { mergeStyle } from '../stylex/compose'
import { isGlyphKey, kbd, kbdGlyph, kbdGroup } from '../stylex/kbd'

// FF's Kbd (registry/default/kbd.tsx, lib/shortcut.tsx at 80c6f1f) on the
// `kbd()` style functions: a shortcut written once in UI SDK's syntax
// (`mod+shift+p`, the syntax `useShortcut` listens for), drawn as one cap per
// key in an outer <kbd>. Each key is UI SDK's `formatShortcut` for the
// platform, with FF's cap labels where they differ (↵, Esc, Space, the arrows
// as glyphs everywhere). The server can't see the platform: it draws the Apple
// caps unless a `ShortcutPlatform` says otherwise, hydration keeps what the
// server drew, and the caps switch to the visitor's platform once settled.
// Menu, Command, Button and Tooltip draw their shortcuts with it.

/** The platform whose caps a shortcut draws: ⌘ ⌥ ⇧ (`apple`) or Ctrl Alt Shift. */
export type ShortcutPlatformName = 'apple' | 'other'

const PlatformContext = createContext<() => ShortcutPlatformName | undefined>(
	() => undefined,
)

export type ShortcutPlatformProps = {
	/**
	 * The platform of the request, from its `Sec-CH-UA-Platform` or
	 * `User-Agent` header: the server and hydration draw its caps, so they
	 * paint as ⌘ or Ctrl from the first frame. Without a provider they draw
	 * `apple`. Pass the same value on the client.
	 */
	platform: ShortcutPlatformName
	children?: JSX.Element
}

/**
 * Tells the server render (and hydration) which caps to draw for every
 * `KeyCaps` inside. Renders no element.
 */
export function ShortcutPlatform(props: ShortcutPlatformProps) {
	return (
		<PlatformContext value={() => props.platform}>
			{props.children}
		</PlatformContext>
	)
}

export type KeyCapsProps = Omit<JSX.HTMLAttributes<HTMLElement>, 'children'> & {
	/**
	 * The shortcut in UI SDK's syntax, keys joined by `+` (`mod+shift+p`), drawn
	 * one cap per key for the platform: `mod` is ⌘ on Apple platforms and Ctrl
	 * elsewhere, `shift` ⇧ or Shift, `alt` ⌥ or Alt, `enter` ↵ or Enter;
	 * `escape` is Esc, `space` Space and the arrows ↑ ↓ ← → everywhere. A
	 * pre-drawn combination (`"⌘⇧P"`) is one cap per glyph; an array draws its
	 * caps as given (`["Page Up"]`). A symbol key (⌘ ⇧ ↵ ↑) is drawn in the sans
	 * face (`kbdGlyph()`), letters and names in the mono face.
	 */
	keys: string | readonly string[]
	/** StyleX overrides for the outer <kbd>, composed after Glaze's. */
	styles?: StyleArg
	/** StyleX overrides for each cap, composed after Glaze's. */
	capStyles?: StyleArg
	/** Ignored: the caps are drawn from `keys`. */
	children?: unknown
}

// FF's cap labels where they differ from UI SDK's (lib/shortcut.tsx CAP_LABELS).
const ownCaps: Record<string, { apple: string; other: string }> = {
	enter: { apple: '↵', other: 'Enter' },
	return: { apple: '↵', other: 'Enter' },
	esc: { apple: 'Esc', other: 'Esc' },
	escape: { apple: 'Esc', other: 'Esc' },
	space: { apple: 'Space', other: 'Space' },
	up: { apple: '↑', other: '↑' },
	arrowup: { apple: '↑', other: '↑' },
	down: { apple: '↓', other: '↓' },
	arrowdown: { apple: '↓', other: '↓' },
	left: { apple: '←', other: '←' },
	arrowleft: { apple: '←', other: '←' },
	right: { apple: '→', other: '→' },
	arrowright: { apple: '→', other: '→' },
}

// A combination already drawn ("⌘K", "⌘⇧P"): one cap per glyph.
const predrawn = /^[⌘⌃⌥⇧↵⌫⌦⇥↑↓←→]+[A-Za-z0-9]?$/

// UI SDK wraps its text in a left-to-right isolate; one cap holds one key.
const isolates = /[⁦-⁩]/g

/** One key's cap text; `apple` undefined is the visitor's platform. */
function capText(key: string, apple: boolean | undefined) {
	const own = ownCaps[key.toLowerCase()]
	if (own) {
		const onApple = apple ?? formatShortcut('mod').includes('⌘')
		return onApple ? own.apple : own.other
	}
	return formatShortcut(key, apple).replace(isolates, '')
}

/** The caps of a shortcut, in order. */
function shortcutCaps(
	keys: string | readonly string[],
	platform?: ShortcutPlatformName,
): string[] {
	if (typeof keys !== 'string') return [...keys]
	const apple = platform === undefined ? undefined : platform === 'apple'
	const caps: string[] = []
	// "mod++" names the plus key: an empty token after the first is a "+".
	const tokens = keys.trim().split('+')
	tokens.forEach((token, index) => {
		const key = token.trim()
		if (key === '') {
			if (index > 0 && caps.at(-1) !== '+') caps.push('+')
			return
		}
		if (predrawn.test(key)) caps.push(...Array.from(key))
		else caps.push(capText(key, apple))
	})
	return caps
}

/**
 * A shortcut as Fluid key caps: `<KeyCaps keys="mod+k" />`. Native attributes
 * and handlers reach the outer <kbd>; hide it from screen readers
 * (`aria-hidden`) when the control already announces its shortcut
 * (`aria-keyshortcuts`).
 */
export function KeyCaps(props: KeyCapsProps) {
	const rest = omit(
		props,
		'keys',
		'styles',
		'capStyles',
		'class',
		'style',
		'children',
	)
	const guess = useContext(PlatformContext)
	// The server and hydration draw the guessed platform (Apple unless a
	// provider says otherwise); once settled, or in a client-only render, the
	// visitor's (`undefined`: UI SDK's detection, which `setPlatform` overrides).
	// Read where the component is created: not reactive.
	const [settled, setSettled] = createSignal(!(isServer || isHydrating()))
	onSettled(() => {
		setSettled(true)
	})
	const platform = (): ShortcutPlatformName | undefined =>
		settled() ? undefined : (guess() ?? 'apple')
	const caps = () => shortcutCaps(props.keys, platform())
	const root = () => kbdGroup(props.styles)
	return (
		<kbd
			{...rest}
			class={[root().class, props.class]}
			style={mergeStyle(root().style, props.style)}
		>
			<For each={caps()} keyed={false}>
				{(cap) => (
					<kbd
						{...(isGlyphKey(cap())
							? kbdGlyph(props.capStyles)
							: kbd(props.capStyles))}
					>
						{cap()}
					</kbd>
				)}
			</For>
		</kbd>
	)
}
