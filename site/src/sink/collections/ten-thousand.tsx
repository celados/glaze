import { IconShuffle } from '@celados/glaze/icons'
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
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createVirtualizer } from '@ui-sdk/core'
import { createSignal, For, onSettled } from 'solid-js'

import { clock, Cover, text } from './shared'

const LIBRARY_SIZE = 10_000
const libWordsA = [
	'Amber',
	'Hollow',
	'Silver',
	'Velvet',
	'Golden',
	'Faded',
	'Electric',
	'Distant',
	'Gentle',
	'Lucid',
	'Crimson',
	'Tender',
	'Restless',
	'Sunken',
	'Bright',
	'Midnight',
	'Northern',
	'Borrowed',
	'Second',
	'Little',
]
const libWordsB = [
	'Avenue',
	'Signal',
	'Orbit',
	'Garden',
	'Mirror',
	'Season',
	'Echo',
	'Harvest',
	'Satellite',
	'Meadow',
	'Station',
	'Fever',
	'Postcard',
	'Canyon',
	'Parade',
	'Telegram',
	'Ballroom',
	'Relay',
	'Monsoon',
	'Atlas',
	'Hours',
	'Departures',
	'Rooftops',
]
const libFirst = [
	'Noa',
	'Elio',
	'Saskia',
	'Bruno',
	'Yara',
	'Idris',
	'Lotte',
	'Mateo',
	'Ines',
	'Kenji',
	'Aurelie',
	'Tobias',
	'Zadie',
	'Ravi',
	'Freya',
	'Olu',
]
const libLast = [
	'Fenwick',
	'Calder',
	'Moreau',
	'Achebe',
	'Lindqvist',
	'Okada',
	'Varela',
	'Brandauer',
	'Quill',
	'Sorensen',
	'Albright',
	'Nakamura',
	'Duarte',
]

function libraryTrack(index: number) {
	const a = libWordsA[(index * 7) % libWordsA.length]
	const b = libWordsB[(index * 13 + Math.floor(index / 23)) % libWordsB.length]
	const first = libFirst[(index * 5 + Math.floor(index / 16)) % libFirst.length]
	const last = libLast[(index * 3 + Math.floor(index / 13)) % libLast.length]
	return {
		title: `${a} ${b}`,
		artist: `${first} ${last}`,
		secs: 140 + ((index * 37) % 220),
		hue: (index * 47) % 360,
	}
}

const s = stylex.create({
	lib: {
		display: 'flex',
		flexDirection: 'column',
		gap: 16,
		alignSelf: 'stretch',
		justifySelf: 'stretch',
		minWidth: 0,
		minHeight: 0,
	},
	head: {
		display: 'flex',
		alignItems: 'flex-end',
		justifyContent: 'space-between',
		gap: 12,
	},
	headStack: { gap: 6 },
	count: {
		fontSize: 44,
		lineHeight: 1,
		fontVariationSettings: font.semibold,
		letterSpacing: typography.letterSpacing9,
		whiteSpace: 'nowrap',
	},
	unit: {
		fontSize: typography.fontSize6,
		fontVariationSettings: font.normal,
		letterSpacing: 0,
		color: colors.mutedForeground,
	},
	area: {
		flex: 1,
		minHeight: 0,
		marginInline: -8,
		marginBottom: -8,
	},
	box: { position: 'relative' },
	row: {
		position: 'absolute',
		top: 0,
		insetInline: 0,
		display: 'grid',
		gridTemplateColumns: '34px minmax(0, 1fr) auto',
		alignItems: 'center',
		gap: 12,
		paddingInline: '8px 12px',
		borderRadius: shape.container,
		backgroundColor: {
			default: null,
			':is([data-jumped])': `color-mix(in oklab, ${brand.accent} 13%, transparent)`,
		},
	},
	meta: { alignItems: 'flex-end' },
	fade: {
		// Non-inheriting on the root (UI SDK): a child reads it through `inherit`.
		'--scroll-area-overflow-y-end': 'inherit',
		position: 'absolute',
		insetInline: 0,
		bottom: 0,
		zIndex: 1,
		height: 'min(40px, var(--scroll-area-overflow-y-end, 0px))',
		backgroundImage: `linear-gradient(transparent, ${colors.muted})`,
		pointerEvents: 'none',
	},
})

/** Only the rows in view render. */
export default function TenThousand() {
	const virtual = createVirtualizer({
		count: () => LIBRARY_SIZE,
		estimate: () => 52,
		overscan: 6,
	})
	const [rows, setRows] = createSignal(virtual.items())
	const [size, setSize] = createSignal(virtual.size())
	const [jumped, setJumped] = createSignal<number | null>(null)
	let viewport: HTMLDivElement | undefined

	onSettled(() => {
		if (!viewport) return
		const unsubscribe = virtual.subscribe(() => {
			setRows(virtual.items())
			setSize(virtual.size())
		})
		const disconnect = virtual.connect(viewport)
		return () => {
			disconnect()
			unsubscribe()
		}
	})

	const jump = () => {
		const index = Math.floor(Math.random() * LIBRARY_SIZE)
		setJumped(index)
		virtual.scrollToIndex(index, { align: 'center' })
	}

	return (
		<div {...stylex.attrs(s.lib)}>
			<header {...stylex.attrs(s.head)}>
				<div {...stylex.attrs(text.stack, s.headStack)}>
					<span {...stylex.attrs(s.count)}>
						10,000 <span {...stylex.attrs(s.unit)}>tracks</span>
					</span>
					<span {...stylex.attrs(text.mono)} aria-live="polite">
						{rows().length} rows in the DOM
					</span>
				</div>
				<button
					type="button"
					onClick={jump}
					{...button({
						variant: 'secondary',
						size: 'compact',
						leadingIcon: true,
					})}
				>
					<IconShuffle {...buttonStyle().icon()} />
					Jump
				</button>
			</header>
			<ScrollArea styles={s.area}>
				<ScrollAreaViewport
					ref={(el: HTMLDivElement) => {
						viewport = el
					}}
					aria-label="Library"
				>
					<ScrollAreaContent>
						<div
							role="list"
							aria-label="Tracks"
							{...stylex.attrs(s.box)}
							style={{ height: `${size()}px` }}
						>
							<For each={rows()} keyed={(row) => row.key}>
								{(row) => {
									const track = () => libraryTrack(row().index)
									return (
										<div
											role="listitem"
											aria-setsize={LIBRARY_SIZE}
											aria-posinset={row().index + 1}
											data-jumped={jumped() === row().index ? '' : undefined}
											{...stylex.attrs(s.row)}
											style={{
												transform: `translateY(${row().start}px)`,
												height: `${row().size}px`,
											}}
										>
											<Cover hue={track().hue} size={34} />
											<span {...stylex.attrs(text.stack)}>
												<span {...stylex.attrs(text.title)}>
													{track().title}
												</span>
												<span {...stylex.attrs(text.sub)}>
													{track().artist}
												</span>
											</span>
											<span {...stylex.attrs(text.stack, s.meta)}>
												<span {...stylex.attrs(text.mono)}>
													{clock(track().secs)}
												</span>
												<span {...stylex.attrs(text.mono)}>
													#{(row().index + 1).toLocaleString('en-US')}
												</span>
											</span>
										</div>
									)
								}}
							</For>
						</div>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<div {...stylex.attrs(s.fade)} />
				<ScrollAreaScrollbar orientation="vertical" />
			</ScrollArea>
		</div>
	)
}
