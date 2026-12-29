import { IconArrowDown } from '@celados/glaze/icons'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import {
	brand,
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createStickToBottom } from '@ui-sdk/core'
import {
	createEffect,
	createMemo,
	createSignal,
	For,
	onSettled,
} from 'solid-js'

import { createInView, prefersReducedMotion, text } from './shared'

const logFiles = [
	['Disc 1/01 Low Season.flac', '41.8 MB'],
	['Disc 1/02 Paper Moon Motel.flac', '37.2 MB'],
	['Disc 1/03 Cold Open.flac', '29.6 MB'],
	['Disc 1/04 Tram Lines.flac', '44.0 MB'],
	['Disc 2/01 Smoke Signals.flac', '35.5 MB'],
	['Disc 2/02 The Long Way Down.flac', '48.3 MB'],
	['Disc 2/03 Tidepool.flac', '31.9 MB'],
	['Disc 2/04 Allotment.flac', '26.7 MB'],
	['booklet.pdf', '12.4 MB'],
]

function logLine(index: number) {
	const [name, size] = logFiles[index % logFiles.length]
	const seconds = 14 * 3600 + 2 * 60 + index * 3
	const time = [
		Math.floor(seconds / 3600),
		Math.floor(seconds / 60) % 60,
		seconds % 60,
	]
		.map((part) => String(part).padStart(2, '0'))
		.join(':')
	const skipped = index % 7 === 5
	return { id: index, time, name, size: skipped ? 'exists' : size, skipped }
}

const s = stylex.create({
	log: {
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		alignSelf: 'stretch',
		width: '100%',
		minWidth: 0,
		minHeight: 0,
	},
	head: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 8,
	},
	live: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
	},
	dot: {
		width: 6,
		height: 6,
		borderRadius: shape.round,
		backgroundColor: {
			default: colors.mutedForeground,
			':is([data-live])': brand.accent,
		},
	},
	wrap: { position: 'relative', flex: 1, minHeight: 0 },
	scroller: {
		height: '100%',
		paddingBlock: 6,
		paddingInline: 8,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		lineHeight: 1.6,
		outline: {
			default: 'none',
			':focus-visible': `2px solid ${brand.focusRing}`,
		},
	},
	line: {
		display: 'grid',
		gridTemplateColumns: 'auto minmax(0, 1fr) auto',
		gap: 8,
		color: {
			default: colors.cardForeground,
			':is([data-skipped])': colors.mutedForeground,
		},
	},
	time: { color: colors.mutedForeground },
	jump: {
		position: 'absolute',
		insetInline: 0,
		bottom: 8,
		marginInline: 'auto',
		width: 'max-content',
		opacity: { default: 0, ':is([data-visible])': 1 },
		translate: { default: '0 6px', ':is([data-visible])': '0 0' },
		pointerEvents: { default: 'none', ':is([data-visible])': 'auto' },
		transitionProperty: 'opacity, translate',
		transitionDuration: motion.fastDuration,
	},
})

/** New lines stay in view until you scroll. */
export default function SyncLog() {
	const view = createInView()
	const stick = createStickToBottom()
	const [following, setFollowing] = createSignal(stick.get().following)
	const [count, setCount] = createSignal(9)
	const lines = createMemo(() =>
		Array.from({ length: Math.min(count(), 120) }, (_, index) =>
			logLine(count() - Math.min(count(), 120) + index),
		),
	)
	let scroller: HTMLDivElement | undefined

	onSettled(() => {
		if (!scroller) return
		const unsubscribe = stick.subscribe(() =>
			setFollowing(stick.get().following),
		)
		const disconnect = stick.connect(scroller)
		return () => {
			disconnect()
			unsubscribe()
		}
	})

	createEffect(
		() => view.inView(),
		(visible) => {
			if (!visible) return
			const timer = setInterval(() => setCount((value) => value + 1), 1100)
			return () => clearInterval(timer)
		},
	)

	return (
		<div ref={view.ref} {...stylex.attrs(s.log)}>
			<div {...stylex.attrs(s.head)}>
				<span {...stylex.attrs(s.live)}>
					<span
						data-live={view.inView() ? '' : undefined}
						{...stylex.attrs(s.dot)}
					/>
					Copying to pocket player
				</span>
				<span {...stylex.attrs(text.mono)}>{count()} files</span>
			</div>
			<div {...stylex.attrs(s.wrap)}>
				<ScrollArea styles={s.scroller}>
					<ScrollAreaViewport
						ref={(el: HTMLDivElement) => {
							scroller = el
						}}
						tabindex="0"
						role="log"
						aria-label="Copy log"
					>
						<ScrollAreaContent>
							<For each={lines()} keyed={(line) => line.id}>
								{(line) => (
									<div
										data-skipped={line().skipped ? '' : undefined}
										{...stylex.attrs(s.line)}
									>
										<span {...stylex.attrs(s.time)}>{line().time}</span>
										<span {...stylex.attrs(text.ellipsis)}>{line().name}</span>
										<span>{line().size}</span>
									</div>
								)}
							</For>
						</ScrollAreaContent>
					</ScrollAreaViewport>
					<ScrollAreaScrollbar />
				</ScrollArea>
				<button
					type="button"
					data-visible={following() ? undefined : ''}
					tabindex={following() ? -1 : 0}
					aria-hidden={following() ? 'true' : undefined}
					onClick={() =>
						stick.scrollToBottom({
							behavior: prefersReducedMotion() ? 'auto' : 'smooth',
						})
					}
					{...button(
						{ variant: 'secondary', size: 'compact', leadingIcon: true },
						s.jump,
					)}
				>
					<IconArrowDown {...buttonStyle().icon()} />
					Jump to latest
				</button>
			</div>
		</div>
	)
}
