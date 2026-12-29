import { IconLock } from '@celados/glaze/icons'
import {
	brand,
	brandScale,
	colors,
	fixed,
	font,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { danger, success, warning } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { For, Match, Show, Switch } from 'solid-js'

import { DesktopParts, EDGES, WINDOWS } from './desktop-plan'

const front = ':is([data-front] *)'
const locked = ':is([aria-disabled=true] *)'

const s = stylex.create({
	desk: {
		display: 'flex',
		flexDirection: 'column',
		alignSelf: 'stretch',
		justifySelf: 'stretch',
		minWidth: 0,
		minHeight: 0,
		overflow: 'hidden',
		borderRadius: shape.container,
		backgroundImage: `radial-gradient(120% 90% at 15% 0%, ${brandScale.step6}, transparent 60%), linear-gradient(160deg, ${brandScale.step8}, ${brandScale.step11})`,
		boxShadow: `0 0 0 1px ${colors.border}`,
		userSelect: 'none',
	},
	menu: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
		flex: 'none',
		height: 24,
		margin: 0,
		paddingInline: 12,
		backgroundColor: `color-mix(in oklab, ${colors.card} 70%, transparent)`,
		backdropFilter: 'blur(10px)',
		color: colors.cardForeground,
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
	},
	size: {
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		fontVariantNumeric: 'tabular-nums',
	},
	area: { position: 'relative', flex: 1, minHeight: 0 },
	win: {
		position: 'absolute',
		display: 'flex',
		flexDirection: 'column',
		overflow: 'hidden',
		borderRadius: shape.item,
		backgroundColor: colors.card,
		boxShadow: {
			default: `0 0 0 1px ${colors.border}, 0 6px 14px -8px ${colors.scrim}`,
			':is([data-front])': `0 0 0 1px ${colors.border}, 0 14px 26px -10px ${colors.scrim}`,
			':is([data-resizing])': `0 0 0 1px ${colors.border}, 0 20px 34px -10px ${colors.scrim}`,
		},
	},
	title: {
		display: 'flex',
		alignItems: 'center',
		gap: 6,
		flex: 'none',
		height: 22,
		paddingInline: 8,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
		backgroundColor: colors.muted,
		color: colors.cardForeground,
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
		lineHeight: 1.3,
		cursor: {
			default: 'grab',
			':is([data-resizing=move] *)': 'grabbing',
			[locked]: 'default',
		},
		outline: 'none',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: -2,
	},
	lights: { display: { default: 'flex', [locked]: 'none' }, gap: 4 },
	light: {
		width: 7,
		height: 7,
		borderRadius: shape.round,
		backgroundColor: colors.border,
	},
	red: { backgroundColor: { default: colors.border, [front]: danger.primary } },
	amber: {
		backgroundColor: { default: colors.border, [front]: warning.primary },
	},
	green: {
		backgroundColor: { default: colors.border, [front]: success.primary },
	},
	name: {
		flex: 1,
		minWidth: 0,
		overflow: 'hidden',
		whiteSpace: 'nowrap',
		textOverflow: 'ellipsis',
	},
	lock: { flex: 'none', color: colors.mutedForeground },
	todo: {
		display: 'flex',
		flexDirection: 'column',
		gap: 6,
		margin: 0,
		paddingBlock: 8,
		paddingInline: 10,
		overflow: 'hidden',
		fontSize: typography.fontSize2,
		lineHeight: 1.3,
		listStyle: 'none',
	},
	item: {
		display: 'flex',
		alignItems: 'center',
		gap: 7,
		whiteSpace: 'nowrap',
		color: {
			default: colors.cardForeground,
			':is([data-done])': colors.mutedForeground,
		},
		textDecoration: { default: null, ':is([data-done])': 'line-through' },
		'::before': {
			content: '""',
			flex: 'none',
			width: 9,
			height: 9,
			borderRadius: shape.round,
			boxShadow: `inset 0 0 0 1.5px ${colors.mutedForeground}`,
		},
	},
	done: {
		'::before': {
			content: '""',
			backgroundColor: brand.accent,
			boxShadow: 'none',
		},
	},
	shell: {
		display: 'flex',
		flexDirection: 'column',
		flex: 1,
		gap: 2,
		margin: 0,
		paddingBlock: 7,
		paddingInline: 9,
		overflow: 'hidden',
		// A terminal stays dark in either mode.
		backgroundColor: fixed.black,
		color: fixed.white,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.4,
		whiteSpace: 'nowrap',
	},
	ok: { color: success.primary },
	timer: {
		display: 'grid',
		placeItems: 'center',
		flex: 1,
		margin: 0,
		fontFamily: font.mono,
		fontSize: typography.fontSize6,
		lineHeight: 1,
		fontVariantNumeric: 'tabular-nums',
	},
	edge: { position: 'absolute', zIndex: 2 },
	n: { top: 0, right: 10, left: 10, height: 5 },
	s: { right: 10, bottom: 0, left: 10, height: 6 },
	e: { top: 10, right: 0, bottom: 10, width: 6 },
	w: { top: 10, bottom: 10, left: 0, width: 6 },
	ne: { top: 0, right: 0, width: 10, height: 10 },
	nw: { top: 0, left: 0, width: 10, height: 10 },
	sw: { bottom: 0, left: 0, width: 10, height: 10 },
	grip: {
		position: 'absolute',
		right: 0,
		bottom: 0,
		zIndex: 3,
		width: 14,
		height: 14,
		padding: 0,
		borderWidth: 0,
		borderRadius: `0 0 ${shape.item} 0`,
		backgroundColor: 'transparent',
		backgroundImage: `linear-gradient(135deg, transparent 0 52%, ${colors.mutedForeground} 52% 59%, transparent 59% 70%, ${colors.mutedForeground} 70% 77%, transparent 77%)`,
		outline: 'none',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineStyle: 'solid',
		outlineColor: brand.focusRing,
		outlineOffset: -2,
	},
})

function WindowBody(props: { id: string }) {
	return (
		<Switch fallback={<p {...stylex.attrs(s.timer)}>24:59</p>}>
			<Match when={props.id === 'reminders'}>
				<ul {...stylex.attrs(s.todo)}>
					<li {...stylex.attrs(s.item, s.done)} data-done="">
						Renew passport
					</li>
					<li {...stylex.attrs(s.item)}>Call the vet</li>
				</ul>
			</Match>
			<Match when={props.id === 'console'}>
				<p {...stylex.attrs(s.shell)}>
					<span>$ npm run build</span>
					<span {...stylex.attrs(s.ok)}>built in 1.84s</span>
				</p>
			</Match>
		</Switch>
	)
}

const windows = Object.entries(WINDOWS).map(([id, win]) => ({ id, ...win }))

/** Move by the title bar, resize from any edge or corner; arrows move, the grip resizes by keys. */
export default function WindowsDemo() {
	return (
		<DesktopParts.Root {...stylex.attrs(s.desk)}>
			{(state) => (
				<>
					<p {...stylex.attrs(s.menu)}>
						<strong>{WINDOWS[state.active].title}</strong>
						<span {...stylex.attrs(s.size)}>
							{state.w} × {state.h}
						</span>
					</p>
					<DesktopParts.Area {...stylex.attrs(s.area)}>
						<For each={windows}>
							{(win) => (
								<DesktopParts.Window value={win.id} {...stylex.attrs(s.win)}>
									<DesktopParts.Titlebar
										value={win.id}
										{...stylex.attrs(s.title)}
									>
										<span {...stylex.attrs(s.lights)} aria-hidden="true">
											<span {...stylex.attrs(s.light, s.red)} />
											<span {...stylex.attrs(s.light, s.amber)} />
											<span {...stylex.attrs(s.light, s.green)} />
										</span>
										<span {...stylex.attrs(s.name)}>{win.title}</span>
										<Show when={win.locked}>
											<IconLock
												size={12}
												aria-label="Locked"
												{...stylex.attrs(s.lock)}
											/>
										</Show>
									</DesktopParts.Titlebar>
									<WindowBody id={win.id} />
									<Show when={!win.locked}>
										<For each={EDGES}>
											{(handle) => (
												<DesktopParts.Edge
													id={`${win.id}-${handle}`}
													box={win.id}
													handle={handle}
													data-at={handle}
													{...stylex.attrs(s.edge, s[handle])}
												/>
											)}
										</For>
										<DesktopParts.Grip
											value={win.id}
											{...stylex.attrs(s.grip)}
										/>
									</Show>
								</DesktopParts.Window>
							)}
						</For>
					</DesktopParts.Area>
				</>
			)}
		</DesktopParts.Root>
	)
}
