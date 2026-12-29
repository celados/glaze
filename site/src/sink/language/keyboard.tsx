import { IconArrowLeft } from '@celados/glaze/icons'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For, Show } from 'solid-js'

import { Key, KEY_ROWS, KeysBoard, KeysRoot } from './keyboard-plan'
import { Hint, Kbd } from './shared'

const ROWS = KEY_ROWS.map((row, index) => ({ index, letters: [...row] }))

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 12,
	},
	typed: { minHeight: 36, margin: 0, fontSize: 32, lineHeight: 1.1 },
	caret: {
		display: 'inline-block',
		width: 2,
		height: 26,
		marginInlineStart: 3,
		verticalAlign: -3,
		backgroundColor: brand.accent,
	},
	board: { display: 'flex', flexDirection: 'column', gap: 4 },
	row: { display: 'flex', gap: 3 },
	row1: { paddingInlineStart: 7 },
	row2: { paddingInlineStart: 18 },
	key: {
		display: 'grid',
		placeItems: 'center',
		width: 21,
		height: 27,
		padding: 0,
		borderWidth: 0,
		borderRadius: shape.small,
		backgroundColor: { default: colors.muted, ':focus-visible': brand.accent },
		boxShadow: `0 1px 0 ${colors.border}`,
		color: {
			default: colors.cardForeground,
			':focus-visible': brand.accentForeground,
		},
		fontFamily: font.sans,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		cursor: 'pointer',
		outline: 'none',
		transform: { default: null, ':active': 'translateY(1px)' },
		transitionProperty: 'background-color, color, transform',
		transitionDuration: motion.fastDuration,
	},
	wide: { width: 36 },
})

/** Arrows move by where the keys sit: up from B lands on the key above it. */
export default function Keyboard() {
	return (
		<KeysRoot {...stylex.props(s.root)}>
			{(state) => (
				<>
					<p aria-live="polite" {...stylex.props(s.typed)}>
						{state.typed}
						<span aria-hidden="true" {...stylex.props(s.caret)} />
					</p>
					<KeysBoard aria-label="QWERTZ keyboard" {...stylex.props(s.board)}>
						<For each={ROWS}>
							{(row) => (
								<div
									{...stylex.props(
										s.row,
										row.index === 1 && s.row1,
										row.index === 2 && s.row2,
									)}
								>
									<For each={row.letters}>
										{(letter) => (
											<Key value={letter} {...stylex.props(s.key)}>
												{letter}
											</Key>
										)}
									</For>
									<Show when={row.index === 2}>
										<Key
											value="back"
											aria-label="Backspace"
											{...stylex.props(s.key, s.wide)}
										>
											<IconArrowLeft size={14} aria-hidden="true" />
										</Key>
									</Show>
								</div>
							)}
						</For>
					</KeysBoard>
					<Hint>
						Focus <Kbd>B</Kbd> and press <Kbd>↑</Kbd>
					</Hint>
				</>
			)}
		</KeysRoot>
	)
}
