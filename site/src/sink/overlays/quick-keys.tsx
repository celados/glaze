// Ported from vercel-labs/ui apps/docs/app/sink/tiles/overlays.tsx §9 (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0): useShortcut with platform-aware hints.
import {
	brand,
	colors,
	font,
	motion,
	shape,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { useShortcut, useShortcutHint } from '@ui-sdk/solid/shortcuts'
import { createEffect, createSignal, For } from 'solid-js'

import { Keys } from './shared'

const quickKeys = [
	{ keys: 'mod+alt+n', label: 'New branch', result: 'Created feat/usage-caps' },
	{
		keys: 'mod+alt+p',
		label: 'Deploy preview',
		result: 'Preview queued for pr-318',
	},
	{
		keys: 'alt+shift+i',
		label: 'Invite teammate',
		result: 'Invite link ready to paste',
	},
]

type QuickKeyItem = (typeof quickKeys)[number]

const canHover = '@media (hover: hover) and (pointer: fine)'

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 6,
		width: '100%',
		maxWidth: 256,
	},
	quick: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 12,
		height: 42,
		paddingBlock: 0,
		paddingInline: '14px 10px',
		borderWidth: 0,
		borderRadius: shape.container,
		backgroundColor: {
			default: colors.muted,
			':hover': { default: null, [canHover]: colors.accent },
			':is([data-hit])': brand.primary,
		},
		color: {
			default: colors.cardForeground,
			':is([data-hit])': brand.primaryForeground,
		},
		fontFamily: font.sans,
		fontSize: 14,
		fontVariationSettings: font.semibold,
		whiteSpace: 'nowrap',
		cursor: 'pointer',
		scale: { default: null, ':is([data-hit])': 1.02 },
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 2,
		transitionProperty: 'background-color, color, scale',
		transitionDuration: motion.moderateDuration,
	},
	out: {
		display: 'block',
		marginTop: 6,
		paddingInlineStart: 2,
		fontSize: 13,
		lineHeight: 1.35,
		color: colors.mutedForeground,
	},
})

function QuickKey(props: {
	item: QuickKeyItem
	onRun: () => void
	hit: boolean
}) {
	const hint = useShortcutHint(() => props.item.keys)
	useShortcut(
		() => props.item.keys,
		() => props.onRun(),
		() => ({ description: props.item.label }),
	)
	return (
		<button
			type="button"
			data-hit={props.hit || undefined}
			aria-keyshortcuts={hint.ariaKeyshortcuts()}
			onClick={() => props.onRun()}
			{...stylex.props(s.quick)}
		>
			<span>{props.item.label}</span>
			<Keys text={hint.text()} />
		</button>
	)
}

/** Each row runs from its button or its shortcut, anywhere on the page. */
export default function QuickKeys() {
	const [last, setLast] = createSignal<number | null>(null)
	// Counts presses so a repeat of the same row flashes again.
	const [flash, setFlash] = createSignal(0)
	createEffect(
		() => flash(),
		(n) => {
			if (!n) return
			const id = setTimeout(() => setFlash(0), 650)
			return () => clearTimeout(id)
		},
	)
	const result = () => {
		const at = last()
		return at === null
			? 'Works from anywhere on the page'
			: quickKeys[at]!.result
	}
	return (
		<div {...stylex.props(s.root)}>
			<For each={quickKeys}>
				{(item, index) => (
					<QuickKey
						item={item}
						hit={flash() > 0 && last() === index()}
						onRun={() => {
							setLast(index())
							setFlash((n) => n + 1)
						}}
					/>
				)}
			</For>
			<output {...stylex.props(s.out)}>{result()}</output>
		</div>
	)
}
