import { Avatar } from '@celados/glaze/avatar'
import { IconArrowDown, IconSend } from '@celados/glaze/icons'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { button } from '@celados/glaze/stylex/button'
import { input } from '@celados/glaze/stylex/input'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { success, warning } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { For, Show } from 'solid-js'

import { ThreadParts } from './chat-plan'

const msgIn = stylex.keyframes({
	from: { opacity: 0, transform: 'translateY(10px) scale(0.97)' },
})

const me = ':is([data-from="me"] *)'
const lastThem = ':is([data-from="them"][data-last] *)'
const lastMe = ':is([data-from="me"][data-last] *)'

const s = stylex.create({
	chat: {
		display: 'flex',
		flexDirection: 'column',
		alignSelf: 'stretch',
		justifySelf: 'stretch',
		minWidth: 0,
		minHeight: 0,
		overflow: 'hidden',
		borderRadius: shape.panel,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	head: {
		display: 'flex',
		flex: 'none',
		alignItems: 'center',
		gap: 10,
		paddingBlock: 12,
		paddingInline: 14,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
	},
	who: {
		display: 'flex',
		flexDirection: 'column',
		gap: 1,
		lineHeight: 1.3,
	},
	name: {
		fontSize: typography.fontSize5,
		fontVariationSettings: font.semibold,
	},
	sub: { fontSize: typography.fontSize3, color: colors.mutedForeground },
	wrap: {
		position: 'relative',
		display: 'flex',
		flex: 1,
		minHeight: 0,
	},
	// The log is a ScrollArea's viewport: the overlay thumb, not the platform
	// bar. The frame fills the wrap; the rows sit in its content.
	logFrame: { display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 },
	logContent: {
		display: 'flex',
		flexDirection: 'column',
		gap: 3,
		paddingTop: 12,
		paddingInline: 12,
		paddingBottom: 4,
	},
	log: {
		flexGrow: 1,
		flexShrink: 1,
		minHeight: 0,
		height: 'auto',
		overscrollBehavior: 'contain',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: -2,
	},
	msg: {
		display: 'flex',
		flex: 'none',
		flexDirection: 'column',
		alignItems: { default: 'flex-start', ':is([data-from="me"])': 'flex-end' },
		alignSelf: { default: null, ':is([data-from="me"])': 'flex-end' },
		maxWidth: '84%',
		marginBottom: { default: null, ':is([data-last])': 8 },
		transformOrigin: {
			default: 'left bottom',
			':is([data-from="me"])': 'right bottom',
		},
		animationName: { default: null, ':is([data-fresh])': msgIn },
		animationDuration: motion.slowDuration,
		animationTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
	},
	bubble: {
		margin: 0,
		paddingBlock: 7,
		paddingInline: 11,
		borderRadius: 16,
		borderEndStartRadius: { default: 16, [lastThem]: 6 },
		borderEndEndRadius: { default: 16, [lastMe]: 6 },
		backgroundColor: { default: colors.muted, [me]: brand.accent },
		color: { default: colors.cardForeground, [me]: brand.accentForeground },
		fontSize: typography.fontSize5,
		lineHeight: 1.35,
		textWrap: 'pretty',
	},
	time: {
		marginTop: 3,
		paddingInline: 4,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
		color: colors.mutedForeground,
	},
	jump: {
		position: 'absolute',
		bottom: 10,
		left: '50%',
		borderRadius: shape.round,
		boxShadow: `0 8px 20px -8px ${colors.scrim}`,
		opacity: { default: 0, ':is([data-visible])': 1 },
		translate: '-50% 0',
		transform: {
			default: 'translateY(8px) scale(0.96)',
			':is([data-visible])': 'none',
		},
		pointerEvents: { default: 'none', ':is([data-visible])': 'auto' },
		transitionProperty: 'opacity, transform',
		transitionDuration: motion.slowDuration,
		transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
	},
	compose: {
		display: 'flex',
		flex: 'none',
		gap: 8,
		paddingTop: 10,
		paddingInline: 12,
		paddingBottom: 8,
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	input: { flex: 1, minWidth: 0, borderRadius: shape.round },
	send: { borderRadius: shape.round },
	foot: {
		display: 'flex',
		flex: 'none',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
		paddingBottom: 10,
		paddingInlineStart: 14,
		paddingInlineEnd: 8,
	},
	follow: {
		display: 'inline-flex',
		alignItems: 'center',
		gap: 6,
		minWidth: 0,
		fontSize: typography.fontSize3,
		lineHeight: 1.3,
		color: colors.mutedForeground,
		whiteSpace: 'nowrap',
	},
	light: {
		flex: 'none',
		width: 7,
		height: 7,
		borderRadius: shape.round,
		backgroundColor: {
			default: warning.primary,
			':is([data-following] *)': success.primary,
		},
		transitionProperty: 'background-color',
		transitionDuration: motion.slowDuration,
	},
})

/** Follows new messages while at the bottom; scroll up and they wait behind a "new messages" button. */
export default function StickyChat() {
	return (
		<ThreadParts.Root {...stylex.attrs(s.chat)}>
			{(state) => (
				<>
					<header {...stylex.attrs(s.head)}>
						<Avatar name="Inês Duarte" color="warning" aria-hidden="true" />
						<span {...stylex.attrs(s.who)}>
							<span {...stylex.attrs(s.name)}>Inês Duarte</span>
							<span {...stylex.attrs(s.sub)}>Clay studio</span>
						</span>
					</header>
					<div {...stylex.attrs(s.wrap)}>
						<ScrollArea styles={s.logFrame}>
							<ThreadParts.Log
								aria-label="Messages with Inês"
								render={(log) => (
									<ScrollAreaViewport {...log} styles={s.log}>
										<ScrollAreaContent styles={s.logContent}>
											{log.children}
										</ScrollAreaContent>
									</ScrollAreaViewport>
								)}
							>
								<For each={state.messages}>
									{(message, index) => (
										<div
											{...stylex.attrs(s.msg)}
											data-from={message.from}
											data-last={
												state.messages[index() + 1]?.from !== message.from
													? ''
													: undefined
											}
											data-fresh={message.fresh ? '' : undefined}
										>
											<p {...stylex.attrs(s.bubble)}>{message.text}</p>
											<Show
												when={
													state.messages[index() + 1]?.from !== message.from
												}
											>
												<span {...stylex.attrs(s.time)}>{message.time}</span>
											</Show>
										</div>
									)}
								</For>
							</ThreadParts.Log>
							<ScrollAreaScrollbar />
						</ScrollArea>
						<ThreadParts.Jump
							{...button(
								{
									variant: 'inverse',
									size: 'compact',
									leadingIcon: true,
								},
								s.jump,
							)}
						>
							<IconArrowDown size={14} aria-hidden="true" />
							{state.newBelow} new{' '}
							{state.newBelow === 1 ? 'message' : 'messages'}
						</ThreadParts.Jump>
					</div>
					<div {...stylex.attrs(s.compose)}>
						<ThreadParts.Input
							aria-label="Message"
							placeholder="Message Inês"
							{...input({}, s.input)}
						/>
						<ThreadParts.Send
							aria-label="Send"
							{...button({ iconOnly: true }, s.send)}
						>
							<IconSend size={16} aria-hidden="true" />
						</ThreadParts.Send>
					</div>
					<div {...stylex.attrs(s.foot)}>
						<span
							{...stylex.attrs(s.follow)}
							data-following={state.following ? '' : undefined}
						>
							<span {...stylex.attrs(s.light)} aria-hidden="true" />
							{state.following ? 'Following' : 'Paused'}
						</span>
						<ThreadParts.Reply
							{...button({ variant: 'ghost', size: 'compact' })}
						>
							Simulate reply
						</ThreadParts.Reply>
					</div>
				</>
			)}
		</ThreadParts.Root>
	)
}
