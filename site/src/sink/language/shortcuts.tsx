import {
	SegmentedControl,
	SegmentedControlItem,
} from '@celados/glaze/segmented-control'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { ariaKeyshortcuts, formatShortcut, matchesShortcut } from '@ui-sdk/core'
import { useShortcutHint } from '@ui-sdk/solid/shortcuts'
import { createSignal, For, onSettled } from 'solid-js'

import { Hint, Kbd } from './shared'

const SHORTCUTS = [
	{ keys: 'mod+d', label: 'Fill down' },
	{ keys: 'mod+;', label: 'Insert today' },
	{ keys: 'mod+shift+l', label: 'Toggle filters' },
]

function capsOf(shortcut: string, apple: boolean) {
	// The label is wrapped in direction isolates so it reads left to right; keycaps don't need them.
	const label = formatShortcut(shortcut, apple).replace(/[‎‏⁦-⁩]/g, '')
	return (apple ? [...label] : label.split('+')).filter(Boolean)
}

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		width: '100%',
		maxWidth: 250,
	},
	platforms: { alignSelf: 'flex-start' },
	list: {
		display: 'flex',
		flexDirection: 'column',
		gap: 4,
		margin: 0,
		padding: 0,
		listStyle: 'none',
	},
	row: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
		width: '100%',
		height: 34,
		paddingBlock: 0,
		paddingInline: '12px 7px',
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: { default: colors.border, ':is([data-hit])': brand.accent },
		borderRadius: shape.container,
		backgroundColor: {
			default: colors.card,
			':is([data-hit])': `color-mix(in oklch, ${brand.accent} 14%, ${colors.card})`,
		},
		color: colors.cardForeground,
		fontFamily: font.sans,
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		cursor: 'pointer',
		transitionProperty: 'background-color, border-color',
		transitionDuration: motion.moderateDuration,
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineColor: brand.focusRing,
		outlineOffset: 2,
	},
	caps: { display: 'flex', gap: 3 },
	hint: { minHeight: 16 },
})

/** One shortcut list, labelled for the platform: ⌘ on a Mac, Ctrl elsewhere. */
export default function Shortcuts() {
	const [chosen, setChosen] = createSignal<boolean | null>(null)
	const hint = useShortcutHint('mod+k')
	const apple = () => chosen() ?? hint.ariaKeyshortcuts().startsWith('Meta')
	const [hit, setHit] = createSignal<string | null>(null)
	let timer: ReturnType<typeof setTimeout> | undefined
	onSettled(() => () => clearTimeout(timer))

	function flash(label: string) {
		setHit(label)
		clearTimeout(timer)
		timer = setTimeout(() => setHit(null), 900)
	}

	function onKeyDown(event: KeyboardEvent) {
		const match = SHORTCUTS.find((item) =>
			matchesShortcut(event, item.keys, apple()),
		)
		if (!match) return
		event.preventDefault()
		flash(match.label)
	}

	return (
		<div onKeyDown={onKeyDown} {...stylex.attrs(s.root)}>
			<SegmentedControl
				aria-label="Platform"
				size="compact"
				value={apple() ? 'mac' : 'windows'}
				onValueChange={(value) => value && setChosen(value === 'mac')}
				styles={s.platforms}
			>
				<SegmentedControlItem value="mac" label="Mac" />
				<SegmentedControlItem value="windows" label="Windows" />
			</SegmentedControl>
			<ul {...stylex.attrs(s.list)}>
				<For each={SHORTCUTS}>
					{(item) => (
						<li>
							<button
								type="button"
								aria-keyshortcuts={ariaKeyshortcuts(item.keys, apple())}
								data-hit={hit() === item.label ? '' : undefined}
								onClick={() => flash(item.label)}
								{...stylex.attrs(s.row)}
							>
								<span>{item.label}</span>
								<span aria-hidden="true" {...stylex.attrs(s.caps)}>
									<For each={capsOf(item.keys, apple())} keyed={false}>
										{(cap) => <Kbd>{cap()}</Kbd>}
									</For>
								</span>
							</button>
						</li>
					)}
				</For>
			</ul>
			<div {...stylex.attrs(s.hint)}>
				<Hint aria-live="polite">
					{hit() ? `${hit()} matched` : 'Focus a row, then press its keys'}
				</Hint>
			</div>
		</div>
	)
}
