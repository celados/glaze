import { IconArchive, IconChevronLeft, IconTrash } from '@celados/glaze/icons'
import { button } from '@celados/glaze/stylex/button'
import {
	brand,
	colors,
	font,
	motion,
	shadows,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { danger, info } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { For, Show } from 'solid-js'

import { INBOX, SwipeParts } from './swipe-plan'

const s = stylex.create({
	inbox: {
		display: 'flex',
		flexDirection: 'column',
		width: '100%',
		maxWidth: 262,
		overflow: 'hidden',
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: shadows.shadow4,
	},
	row: {
		position: 'relative',
		overflow: 'hidden',
		touchAction: 'pan-y',
		userSelect: 'none',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: -2,
	},
	next: {
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	actions: {
		position: 'absolute',
		insetBlock: 0,
		insetInlineEnd: 0,
		display: 'flex',
	},
	action: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		justifyContent: 'center',
		gap: 2,
		width: 64,
		borderWidth: 0,
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
		cursor: 'pointer',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: 'currentColor',
		outlineOffset: -4,
	},
	archive: { backgroundColor: info.primary, color: info.primaryForeground },
	remove: { backgroundColor: danger.primary, color: danger.primaryForeground },
	content: {
		position: 'relative',
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		paddingBlock: 10,
		paddingInline: 14,
		backgroundColor: colors.card,
		cursor: { default: 'grab', ':is([data-swiping])': 'grabbing' },
		transitionProperty: { default: 'transform', ':is([data-swiping])': 'none' },
		transitionDuration: motion.slowSpringDuration,
		transitionTimingFunction: motion.slowSpringEasing,
	},
	text: {
		display: 'flex',
		flex: 1,
		flexDirection: 'column',
		gap: 2,
		minWidth: 0,
	},
	cue: {
		flex: 'none',
		color: colors.mutedForeground,
		opacity: { default: null, ':is([data-swipe] *)': 0 },
		transitionProperty: 'opacity',
		transitionDuration: motion.moderateDuration,
	},
	title: {
		overflow: 'hidden',
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	meta: {
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
	empty: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 12,
		padding: 14,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
})

/** Swipe a row left to reveal Archive and Delete, or all the way to delete it; focused, the arrows open it. */
export default function SwipeRows() {
	return (
		<SwipeParts.Root {...stylex.attrs(s.inbox)}>
			{(state) => (
				<Show
					when={state.rows.length}
					fallback={
						<div {...stylex.attrs(s.empty)}>
							<span>All caught up</span>
							<SwipeParts.Restore {...button({ variant: 'secondary' })}>
								Restore
							</SwipeParts.Restore>
						</div>
					}
				>
					<For each={state.rows}>
						{(key, index) => (
							<SwipeParts.Row
								value={key}
								{...stylex.attrs(s.row, index() > 0 && s.next)}
							>
								<SwipeParts.Actions value={key} {...stylex.attrs(s.actions)}>
									<SwipeParts.Archive
										value={key}
										{...stylex.attrs(s.action, s.archive)}
									>
										<IconArchive size={16} aria-hidden="true" />
										Archive
									</SwipeParts.Archive>
									<SwipeParts.Remove
										value={key}
										{...stylex.attrs(s.action, s.remove)}
									>
										<IconTrash size={16} aria-hidden="true" />
										Delete
									</SwipeParts.Remove>
								</SwipeParts.Actions>
								<SwipeParts.Content value={key} {...stylex.attrs(s.content)}>
									<span {...stylex.attrs(s.text)}>
										<span {...stylex.attrs(s.title)}>{INBOX[key]!.title}</span>
										<span {...stylex.attrs(s.meta)}>{INBOX[key]!.meta}</span>
									</span>
									<IconChevronLeft
										size={16}
										aria-hidden="true"
										{...stylex.attrs(s.cue)}
									/>
								</SwipeParts.Content>
							</SwipeParts.Row>
						)}
					</For>
				</Show>
			)}
		</SwipeParts.Root>
	)
}
