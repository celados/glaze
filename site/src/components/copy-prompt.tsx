import type { StyleXStyles } from '@stylexjs/stylex'

import { IconCheck, IconCopy } from '@celados/glaze/icons'
import { button } from '@celados/glaze/stylex/button'
import { motion, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createEffect, createSignal, Show, useContext } from 'solid-js'

import type { Settings } from '../../gateway/src/settings'

import { buildInstallPrompt } from '../lib/install-prompt'
import { SettingsContext } from '../lib/settings-context'

const s = stylex.create({
	// The copy glyph and the check share one cell at the button's icon size
	// (14px compact, as FF's), so the button never changes width.
	cell: {
		display: 'grid',
		flexShrink: 0,
		width: size.icon,
		height: size.icon,
	},
	glyph: {
		gridColumnStart: 1,
		gridRowStart: 1,
		width: size.icon,
		height: size.icon,
		transitionProperty: 'opacity, scale, filter',
		transitionDuration: {
			default: '60ms',
			'@media (prefers-reduced-motion: reduce)': '0s',
		},
		transitionTimingFunction: 'ease-in',
	},
	// The glyph arriving outlasts the one leaving (FF's fast tier: 80ms in,
	// 60ms out), so the swap never shows an empty cell.
	shown: {
		opacity: 1,
		scale: 1,
		filter: 'blur(0px)',
		transitionDuration: {
			default: motion.fastDuration,
			'@media (prefers-reduced-motion: reduce)': '0s',
		},
		transitionTimingFunction: 'ease-out',
	},
	hidden: { opacity: 0, scale: 0.6, filter: 'blur(4px)' },
	hiddenText: {
		position: 'absolute',
		width: 1,
		height: 1,
		overflow: 'hidden',
		clipPath: 'inset(50%)',
		whiteSpace: 'nowrap',
	},
})

/**
 * "Copy install prompt" (FF's StarterPromptButton): copies a brief for a coding
 * agent that installs Glaze and applies the theme set in the panel. A doc
 * page's Installation passes its own brief and FF's "Copy prompt" label. The
 * label never changes; the leading copy glyph turns into a check for 2s and a
 * hidden "Copied" is read out.
 */
export function CopyPromptButton(props: {
	size?: 'compact' | 'default'
	styles?: StyleXStyles
	/** The brief for the current settings; defaults to the install prompt. */
	prompt?: (settings: Settings) => string
	/** Defaults to "Copy install prompt". */
	label?: string
}) {
	const { settings } = useContext(SettingsContext)
	const [copied, setCopied] = createSignal(false)
	createEffect(
		() => copied(),
		(done) => {
			if (!done) return
			const id = setTimeout(() => setCopied(false), 2000)
			return () => clearTimeout(id)
		},
	)
	const copy = async () => {
		const text = (props.prompt ?? buildInstallPrompt)(settings())
		try {
			await navigator.clipboard.writeText(text)
		} catch {
			// Clipboard denied (an insecure origin, no permission): nothing copied.
			return
		}
		setCopied(true)
	}
	return (
		<button
			type="button"
			aria-live="polite"
			onClick={() => void copy()}
			{...button({ size: props.size, leadingIcon: true }, props.styles)}
		>
			<span aria-hidden="true" {...stylex.props(s.cell)}>
				<IconCopy {...stylex.props(s.glyph, copied() ? s.hidden : s.shown)} />
				<IconCheck {...stylex.props(s.glyph, copied() ? s.shown : s.hidden)} />
			</span>
			{props.label ?? 'Copy install prompt'}
			<Show when={copied()}>
				<span {...stylex.props(s.hiddenText)}>Copied</span>
			</Show>
		</button>
	)
}
