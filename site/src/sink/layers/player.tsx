import {
	Dialog,
	DialogBackdrop,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
	DialogTrigger,
} from '@celados/glaze/dialog'
import {
	IconLink,
	IconPause,
	IconPlay,
	IconRotateCcw,
	IconRotateCw,
	IconShare2,
} from '@celados/glaze/icons'
import { button } from '@celados/glaze/stylex/button'
import {
	brand,
	brandScale,
	colors,
	fixed,
	font,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { bindPersistentLayer, supportsTopLayer } from '@ui-sdk/core'
import { createEffect, createSignal, onSettled, Show } from 'solid-js'

const episodeLength = 47 * 60 + 12

const clock = (seconds: number) =>
	`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

const bounce = stylex.keyframes({ to: { height: 14 } })

const playing = ':is([data-playing] *)'

const s = stylex.create({
	listen: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'stretch',
		gap: 10,
		width: '100%',
		maxWidth: 300,
	},
	slot: { height: 128 },
	player: {
		display: 'grid',
		gridTemplateColumns: '44px 1fr',
		gridTemplateAreas:
			'"cover track" "progress progress" "transport transport"',
		columnGap: 10,
		rowGap: 8,
		alignItems: 'center',
		boxSizing: 'border-box',
		height: 128,
		margin: 0,
		padding: 12,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		color: colors.cardForeground,
		fontFamily: font.sans,
		fontSize: typography.fontSize5,
		lineHeight: 1.4,
		boxShadow: `0 10px 24px -14px ${colors.scrim}`,
		overflow: 'visible',
	},
	// In the top layer, above the dialog: fixed where it sat in the tile.
	lifted: (top: string, left: string, width: string) => ({
		position: 'fixed',
		inset: 'auto',
		top,
		left,
		width,
		boxShadow: `0 10px 24px -14px ${colors.scrim}, 0 0 0 4px color-mix(in oklab, ${brand.accent} 30%, transparent)`,
	}),
	cover: {
		gridArea: 'cover',
		display: 'grid',
		placeItems: 'end center',
		boxSizing: 'border-box',
		width: 44,
		height: 44,
		paddingBottom: 9,
		borderRadius: shape.small,
		backgroundImage: `radial-gradient(circle at 30% 25%, ${brandScale.step7}, transparent 60%), linear-gradient(140deg, ${brandScale.step9}, ${brandScale.step11})`,
	},
	eq: { display: 'flex', alignItems: 'flex-end', gap: 2, height: 14 },
	bar: {
		width: 3,
		height: 4,
		borderRadius: 1,
		backgroundColor: fixed.white,
		animationName: {
			default: null,
			[playing]: {
				default: bounce,
				'@media (prefers-reduced-motion: reduce)': null,
			},
		},
		animationDuration: '900ms',
		animationTimingFunction: 'ease-in-out',
		animationIterationCount: 'infinite',
		animationDirection: 'alternate',
	},
	bar2: { animationDelay: '-300ms' },
	bar3: { animationDelay: '-600ms' },
	track: {
		gridArea: 'track',
		display: 'flex',
		flexDirection: 'column',
		minWidth: 0,
	},
	title: {
		fontVariationSettings: font.semibold,
		whiteSpace: 'nowrap',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
	},
	show: {
		fontSize: typography.fontSize3,
		color: colors.mutedForeground,
		whiteSpace: 'nowrap',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
	},
	progress: {
		gridArea: 'progress',
		display: 'flex',
		alignItems: 'center',
		gap: 8,
	},
	time: {
		fontFamily: font.mono,
		fontSize: typography.fontSize1,
		color: colors.mutedForeground,
		fontVariantNumeric: 'tabular-nums',
	},
	meter: {
		flex: 1,
		height: 4,
		overflow: 'hidden',
		borderRadius: shape.round,
		backgroundColor: colors.muted,
	},
	fill: {
		display: 'block',
		height: '100%',
		borderRadius: 'inherit',
		backgroundColor: brand.accent,
		transitionProperty: 'width',
		transitionDuration: '1s',
		transitionTimingFunction: 'linear',
	},
	transport: {
		gridArea: 'transport',
		display: 'flex',
		justifyContent: 'center',
		gap: 14,
	},
	share: { alignSelf: 'center' },
	link: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		height: 38,
		boxSizing: 'border-box',
		marginTop: 4,
		paddingInline: 12,
		borderWidth: 1,
		borderStyle: 'solid',
		borderColor: colors.border,
		borderRadius: shape.input,
		backgroundColor: colors.muted,
		color: colors.mutedForeground,
	},
	linkIcon: { flex: 'none' },
	linkInput: {
		flex: 1,
		minWidth: 0,
		borderWidth: 0,
		backgroundColor: 'transparent',
		fontFamily: font.mono,
		fontSize: typography.fontSize4,
		color: colors.foreground,
		// oxlint-disable-next-line glaze-stylex/focus-outline -- the read-only link text; the box is the visible control
		outline: 'none',
	},
	actions: { display: 'flex', justifyContent: 'flex-end', gap: 8 },
})

/** A mini player that stays usable above a modal dialog: lifted into the top layer, bound persistent. */
export default function Player() {
	const [isPlaying, setPlaying] = createSignal(false)
	const [elapsed, setElapsed] = createSignal(12 * 60 + 34)
	const [lifted, setLifted] = createSignal<DOMRect | null>(null)
	let player!: HTMLDivElement

	// Releases the binding on dispose.
	onSettled(() => {
		const release = bindPersistentLayer(player)
		return release
	})

	createEffect(isPlaying, (on) => {
		if (!on) return
		const timer = setInterval(
			() => setElapsed((seconds) => Math.min(seconds + 1, episodeLength)),
			1000,
		)
		return () => clearInterval(timer)
	})

	// Once `popover="manual"` is on the element, show it: it enters the top layer after the dialog.
	createEffect(lifted, (rect) => {
		if (rect) player.showPopover()
	})

	const skip = (seconds: number) =>
		setElapsed((current) =>
			Math.min(Math.max(current + seconds, 0), episodeLength),
		)

	return (
		<div {...stylex.attrs(s.listen)}>
			<div {...stylex.attrs(s.slot)}>
				<div
					ref={player}
					data-playing={isPlaying() ? '' : undefined}
					popover={lifted() ? 'manual' : undefined}
					{...stylex.attrs(
						s.player,
						lifted() &&
							s.lifted(
								`${lifted()!.top}px`,
								`${lifted()!.left}px`,
								`${lifted()!.width}px`,
							),
					)}
				>
					<span {...stylex.attrs(s.cover)} aria-hidden="true">
						<span {...stylex.attrs(s.eq)}>
							<span {...stylex.attrs(s.bar)} />
							<span {...stylex.attrs(s.bar, s.bar2)} />
							<span {...stylex.attrs(s.bar, s.bar3)} />
						</span>
					</span>
					<span {...stylex.attrs(s.track)}>
						<span {...stylex.attrs(s.title)}>Shipping on Fridays</span>
						<span {...stylex.attrs(s.show)}>Changelog Radio · Ep. 112</span>
					</span>
					<span {...stylex.attrs(s.transport)}>
						<button
							type="button"
							{...button({
								variant: 'ghost',
								iconOnly: true,
								shape: 'pill',
								size: 'compact',
							})}
							aria-label="Back 15 seconds"
							onClick={() => skip(-15)}
						>
							<IconRotateCcw size={16} />
						</button>
						<button
							type="button"
							{...button({ iconOnly: true, shape: 'pill', size: 'compact' })}
							aria-label={isPlaying() ? 'Pause' : 'Play'}
							onClick={() => setPlaying(!isPlaying())}
						>
							<Show when={isPlaying()} fallback={<IconPlay size={16} />}>
								<IconPause size={16} />
							</Show>
						</button>
						<button
							type="button"
							{...button({
								variant: 'ghost',
								iconOnly: true,
								shape: 'pill',
								size: 'compact',
							})}
							aria-label="Forward 30 seconds"
							onClick={() => skip(30)}
						>
							<IconRotateCw size={16} />
						</button>
					</span>
					<span {...stylex.attrs(s.progress)}>
						<span {...stylex.attrs(s.time)}>{clock(elapsed())}</span>
						<span
							{...stylex.attrs(s.meter)}
							role="progressbar"
							aria-label="Played"
							aria-valuemin={0}
							aria-valuemax={episodeLength}
							aria-valuenow={elapsed()}
							aria-valuetext={clock(elapsed())}
						>
							<span
								{...stylex.attrs(s.fill)}
								style={{ width: `${(elapsed() / episodeLength) * 100}%` }}
							/>
						</span>
						<span {...stylex.attrs(s.time)}>
							-{clock(episodeLength - elapsed())}
						</span>
					</span>
				</div>
			</div>
			<Dialog
				onOpenChange={(open) => {
					if (open && supportsTopLayer()) {
						setLifted(player.getBoundingClientRect())
					}
				}}
				onOpenChangeComplete={(open) => {
					if (!open && lifted()) {
						player.hidePopover()
						setLifted(null)
					}
				}}
			>
				<DialogTrigger
					render={(props) => (
						<button
							{...props}
							{...button(
								{
									variant: 'secondary',
									size: 'compact',
									leadingIcon: true,
								},
								s.share,
							)}
						>
							<IconShare2 size={15} aria-hidden="true" />
							Share episode
						</button>
					)}
				/>
				<DialogBackdrop />
				<DialogContent>
					<DialogTitle>Share episode</DialogTitle>
					<DialogDescription>
						The player keeps going. Pause or skip it while you’re here.
					</DialogDescription>
					<div {...stylex.attrs(s.link)}>
						<IconLink
							size={14}
							aria-hidden="true"
							{...stylex.attrs(s.linkIcon)}
						/>
						<input
							{...stylex.attrs(s.linkInput)}
							aria-label="Episode link"
							readonly
							value={`changelog.fm/112?t=${elapsed()}`}
						/>
					</div>
					<div {...stylex.attrs(s.actions)}>
						<DialogClose
							render={(props) => (
								<button {...props} {...button()}>
									Done
								</button>
							)}
						/>
					</div>
				</DialogContent>
			</Dialog>
		</div>
	)
}
