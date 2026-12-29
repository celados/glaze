import { IconGripVertical } from '@celados/glaze/icons'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { BoardParts, CARDS, COLUMNS } from './board-plan'
import { createFlip } from './shared'

const preview = ':is([data-drag-preview])'
const lifted = ':is([data-moving]:not([data-drag-preview]))'
const ghost = ':is([data-dragging]:not([data-drag-preview]))'

const s = stylex.create({
	board: {
		containerType: 'inline-size',
		position: 'relative',
		display: 'grid',
		gridTemplateColumns: '1fr 1fr',
		gap: 12,
		width: '100%',
		alignSelf: 'stretch',
	},
	col: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		minWidth: 0,
		padding: 10,
		borderRadius: shape.panel,
		backgroundColor: colors.card,
	},
	head: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingInline: 10,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	count: {
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1,
	},
	list: {
		display: 'flex',
		flex: 1,
		flexDirection: 'column',
		gap: 6,
		minHeight: 40,
	},
	card: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		height: 34,
		paddingInline: '6px 10px',
		borderRadius: shape.item,
		backgroundColor: colors.background,
		boxShadow: {
			default: `0 0 0 1px ${colors.border}`,
			[lifted]: `0 0 0 2px ${brand.accent}, 0 10px 20px -12px ${colors.scrim}`,
			[ghost]: `inset 0 0 0 1px ${colors.mutedForeground}`,
			[preview]: `0 16px 28px -10px ${colors.scrim}`,
		},
		opacity: { default: null, [ghost]: 0.4 },
		rotate: { default: null, [preview]: '-2deg' },
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		cursor: { default: 'grab', [preview]: 'grabbing' },
		touchAction: 'none',
		userSelect: 'none',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: 1,
		transitionProperty: 'opacity, box-shadow',
		transitionDuration: motion.moderateDuration,
	},
	grip: { flex: 'none', color: colors.mutedForeground },
	title: {
		flex: 1,
		minWidth: 0,
		overflow: 'hidden',
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	tag: {
		display: { default: null, '@container (max-width: 460px)': 'none' },
		flex: 'none',
		paddingBlock: 2,
		paddingInline: 6,
		borderRadius: shape.small,
		backgroundColor: `color-mix(in oklab, ${brand.accent} 12%, transparent)`,
		color: brand.text,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
	},
})

/** Drag cards across columns, or focus one and use the arrows; the others make room. */
export default function Board() {
	let root: HTMLElement | undefined
	return (
		<BoardParts.Root ref={(el) => (root = el)} {...stylex.props(s.board)}>
			{(state) => {
				createFlip(
					() => root,
					() => JSON.stringify(state.lists),
				)
				return (
					<For each={Object.keys(COLUMNS)}>
						{(list) => (
							<section {...stylex.props(s.col)}>
								<header {...stylex.props(s.head)}>
									<span>{COLUMNS[list]}</span>
									<span {...stylex.props(s.count)}>
										{state.lists[list]?.length ?? 0}
									</span>
								</header>
								<BoardParts.Column value={list} {...stylex.props(s.list)}>
									<For each={state.lists[list] ?? []}>
										{(key) => (
											<BoardParts.Card value={key} {...stylex.props(s.card)}>
												<IconGripVertical
													size={14}
													aria-hidden="true"
													{...stylex.props(s.grip)}
												/>
												<span {...stylex.props(s.title)}>
													{CARDS[key]!.title}
												</span>
												<span {...stylex.props(s.tag)}>{CARDS[key]!.tag}</span>
											</BoardParts.Card>
										)}
									</For>
								</BoardParts.Column>
							</section>
						)}
					</For>
				)
			}}
		</BoardParts.Root>
	)
}
