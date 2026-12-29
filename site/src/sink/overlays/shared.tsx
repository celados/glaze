// Shared by the overlays tiles (ported from vercel-labs/ui apps/docs/app/sink/tiles/overlays.tsx,
// @ui-sdk/solid@0.1.0-beta.24, Apache-2.0).
import type { StyleXStyles } from '@stylexjs/stylex'

import { kbd, kbdGroup } from '@celados/glaze/stylex/kbd'
import { colors, font } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

export const wait = (ms: number) =>
	new Promise<void>((resolve) => setTimeout(resolve, ms))

const s = stylex.create({
	avatar: {
		display: 'inline-grid',
		placeItems: 'center',
		flex: 'none',
		width: 28,
		height: 28,
		borderRadius: '50%',
		backgroundColor: colors.muted,
		color: colors.mutedForeground,
		fontFamily: font.sans,
		fontSize: 11,
		fontVariationSettings: font.semibold,
		lineHeight: 1,
		letterSpacing: '0.02em',
	},
	sm: { width: 24, height: 24 },
	lg: { width: 38, height: 38, fontSize: 12.5 },
})

/** A decorative initials disc; the person's name is always written beside it. */
export function Avatar(props: {
	initials: string
	size?: 'sm' | 'md' | 'lg'
	/** Caller styles, composed last (an overlap ring, a larger size). */
	styles?: StyleXStyles
}) {
	return (
		<span
			aria-hidden="true"
			{...stylex.attrs(
				s.avatar,
				props.size === 'sm' && s.sm,
				props.size === 'lg' && s.lg,
				props.styles,
			)}
		>
			{props.initials}
		</span>
	)
}

/** Splits a formatted hint into keycaps: "Ctrl+Alt+N" or "⌥⌘N". */
export function Keys(props: { text: string }) {
	// The hint wraps its keys in bidi isolates (U+2066…U+2069); keep only the visible keys.
	const keys = () => {
		const visible = props.text.replace(/[⁦-⁩]/g, '')
		return visible.includes('+') ? visible.split('+') : [...visible]
	}
	return (
		<kbd aria-hidden="true" {...kbdGroup()}>
			<For each={keys()}>{(key) => <kbd {...kbd()}>{key}</kbd>}</For>
		</kbd>
	)
}
