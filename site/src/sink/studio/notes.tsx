import { IconUndo2 } from '@celados/glaze/icons'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { kbd, kbdGroup } from '@celados/glaze/stylex/kbd'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { useShortcutHint } from '@ui-sdk/solid/shortcuts'
import { For, Repeat } from 'solid-js'

import { NotesParts } from './notes-plan'

/** A shortcut's label comes wrapped in direction isolates; keycaps want the bare glyphs. */
const keycaps = (label: string) => {
	const bare = label.replace(/[⁦-⁩]/g, '')
	return bare.includes('+') ? bare.split('+') : [...bare]
}

function Keys(props: { shortcut: string }) {
	const hint = useShortcutHint(() => props.shortcut)
	return (
		<kbd {...kbdGroup()} aria-hidden="true">
			<For each={keycaps(hint.text())}>
				{(key) => <kbd {...kbd()}>{key}</kbd>}
			</For>
		</kbd>
	)
}

const s = stylex.create({
	notes: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		width: '100%',
		maxWidth: 272,
		paddingBlock: '12px 10px',
		paddingInline: 14,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}, 0 12px 28px -16px ${colors.scrim}`,
	},
	head: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
	},
	title: {
		fontSize: typography.fontSize4,
		lineHeight: 1.3,
		fontVariationSettings: font.semibold,
	},
	input: {
		display: 'block',
		width: '100%',
		height: 66,
		margin: 0,
		padding: 0,
		borderWidth: 0,
		borderRadius: 2,
		resize: 'none',
		backgroundColor: 'transparent',
		backgroundImage: `linear-gradient(transparent 21px, ${colors.border} 21px 22px)`,
		backgroundSize: '100% 22px',
		backgroundAttachment: 'local',
		color: colors.cardForeground,
		caretColor: brand.accent,
		fontFamily: font.sans,
		fontSize: typography.fontSize5,
		lineHeight: '22px',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 4,
	},
	foot: {
		display: 'flex',
		alignItems: 'center',
		gap: 6,
		paddingTop: 8,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	mirrored: { transform: 'scaleX(-1)' },
	count: {
		minWidth: '1ch',
		fontFamily: font.mono,
		fontVariantNumeric: 'tabular-nums',
	},
	trail: {
		display: 'flex',
		alignItems: 'center',
		gap: 3,
		marginInlineStart: 'auto',
	},
	step: {
		width: 6,
		height: 6,
		borderRadius: 2,
		backgroundColor: colors.mutedForeground,
		transitionProperty: 'background-color, width',
		transitionDuration: motion.moderateDuration,
	},
	now: { width: 12, backgroundColor: brand.accent },
	ahead: {
		backgroundColor: 'transparent',
		boxShadow: `inset 0 0 0 1.5px ${colors.borderStrong}`,
	},
})

/** Typing records into an undo stack in runs; Mod+Z and Mod+Shift+Z or the buttons walk it. */
export default function NoteHistory() {
	const undo = useShortcutHint('mod+z')
	const redo = useShortcutHint('mod+shift+z')
	return (
		<NotesParts.Root {...stylex.props(s.notes)}>
			{(state) => (
				<>
					<header {...stylex.props(s.head)}>
						<span {...stylex.props(s.title)}>Before Saturday</span>
						<Keys shortcut="mod+z" />
					</header>
					<NotesParts.Input
						aria-label="Note"
						aria-keyshortcuts={`${undo.ariaKeyshortcuts()} ${redo.ariaKeyshortcuts()}`}
						rows={3}
						spellcheck={false}
						{...stylex.props(s.input)}
					/>
					<footer {...stylex.props(s.foot)}>
						<NotesParts.Undo
							{...button({
								variant: 'secondary',
								size: 'compact',
								leadingIcon: true,
							})}
							aria-label={`Undo, ${state.back} ${state.back === 1 ? 'step' : 'steps'}`}
						>
							<IconUndo2 aria-hidden="true" {...buttonStyle().icon()} />
							<span {...stylex.props(s.count)}>{state.back}</span>
						</NotesParts.Undo>
						<NotesParts.Redo
							{...button({
								variant: 'secondary',
								size: 'compact',
								leadingIcon: true,
							})}
							aria-label={`Redo, ${state.ahead} ${state.ahead === 1 ? 'step' : 'steps'}`}
						>
							<IconUndo2
								aria-hidden="true"
								{...buttonStyle().icon(s.mirrored)}
							/>
							<span {...stylex.props(s.count)}>{state.ahead}</span>
						</NotesParts.Redo>
						<span {...stylex.props(s.trail)} aria-hidden="true">
							<Repeat count={state.back + 1 + state.ahead}>
								{(index) => (
									<i
										data-at={
											index < state.back
												? 'past'
												: index === state.back
													? 'now'
													: 'ahead'
										}
										{...stylex.props(
											s.step,
											index === state.back && s.now,
											index > state.back && s.ahead,
										)}
									/>
								)}
							</Repeat>
						</span>
					</footer>
				</>
			)}
		</NotesParts.Root>
	)
}
