import { IconMusic } from '@celados/glaze/icons'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import {
	brand,
	colors,
	font,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { text } from './shared'

const lyrics = [
	[
		'The freight yard hums in a minor key',
		'Sodium light on the overpass',
		'You fold the map the wrong way round',
		'And we laugh till the windows fog',
	],
	[
		'Four in the morning, northbound',
		'Every town just a name and a bell',
		'Keep the radio low, keep the heater on',
		'We’ll be home before the gulls',
	],
	[
		'Somewhere a baker lifts the shutters',
		'Somewhere a ferry starts its turn',
		'I count the poles like rosary beads',
		'You sleep with your boots still on',
	],
	[
		'Four in the morning, northbound',
		'Nothing ahead but the long white line',
		'If the road runs out, we’ll walk it',
		'We’ll be home before the gulls',
	],
]

const s = stylex.create({
	lyrics: {
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		alignSelf: 'stretch',
		width: '100%',
		maxWidth: 340,
		minHeight: 0,
		marginInline: 'auto',
	},
	head: {
		display: 'flex',
		alignItems: 'center',
		gap: 8,
		fontSize: typography.fontSize3,
		fontVariationSettings: font.semibold,
	},
	note: { flex: 'none', color: brand.accent },
	artist: { color: colors.mutedForeground },
	area: { flex: 1, minHeight: 0 },
	content: { paddingBlock: '8px 16px', paddingInlineEnd: 18 },
	verse: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		marginTop: 0,
		marginBottom: 20,
	},
	line: {
		fontSize: typography.fontSize7,
		lineHeight: 1.3,
		letterSpacing: typography.letterSpacing7,
		textWrap: 'balance',
		color: {
			default: colors.mutedForeground,
			':is([data-chorus] *)': colors.cardForeground,
		},
	},
	fadeTop: {
		// Non-inheriting on the root (UI SDK): a child reads it through `inherit`.
		'--scroll-area-overflow-y-start': 'inherit',
		position: 'absolute',
		insetInline: 0,
		top: 0,
		zIndex: 1,
		height: 'min(28px, var(--scroll-area-overflow-y-start, 0px))',
		backgroundImage: `linear-gradient(${colors.background}, transparent)`,
		pointerEvents: 'none',
	},
	fadeBottom: {
		'--scroll-area-overflow-y-end': 'inherit',
		position: 'absolute',
		insetInline: 0,
		bottom: 0,
		zIndex: 1,
		height: 'min(40px, var(--scroll-area-overflow-y-end, 0px))',
		backgroundImage: `linear-gradient(transparent, ${colors.background})`,
		pointerEvents: 'none',
	},
	reading: {
		'--scroll-area-progress-y': 'inherit',
		position: 'absolute',
		top: 0,
		insetInlineStart: 0,
		insetInlineEnd: 14,
		zIndex: 2,
		height: 2,
		borderRadius: shape.round,
		backgroundColor: brand.accent,
		transform: 'scaleX(var(--scroll-area-progress-y, 0))',
		transformOrigin: 'left',
		pointerEvents: 'none',
	},
})

/** Custom thumb, fades at both edges. */
export default function Lyrics() {
	return (
		<div {...stylex.attrs(s.lyrics)}>
			<div {...stylex.attrs(s.head)}>
				<IconMusic size={16} aria-hidden="true" {...stylex.attrs(s.note)} />
				<span {...stylex.attrs(text.ellipsis)}>
					Four in the Morning, Northbound{' '}
					<span {...stylex.attrs(s.artist)}>· Wren &amp; the Tidelines</span>
				</span>
			</div>
			<ScrollArea styles={s.area}>
				<ScrollAreaViewport aria-label="Lyrics">
					<ScrollAreaContent styles={s.content}>
						<For each={lyrics}>
							{(verse, index) => (
								<p
									data-chorus={index() % 2 === 1 ? '' : undefined}
									{...stylex.attrs(s.verse)}
								>
									<For each={verse}>
										{(line) => <span {...stylex.attrs(s.line)}>{line}</span>}
									</For>
								</p>
							)}
						</For>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<div {...stylex.attrs(s.fadeTop)} />
				<div {...stylex.attrs(s.fadeBottom)} />
				<div {...stylex.attrs(s.reading)} aria-hidden="true" />
				<ScrollAreaScrollbar orientation="vertical" />
			</ScrollArea>
		</div>
	)
}
