import { IconPause, IconPlay, IconVolume2 } from '@celados/glaze/icons'
import {
	Progress,
	ProgressIndicator,
	ProgressTrack,
} from '@celados/glaze/progress'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import { listboxStyle } from '@celados/glaze/stylex/listbox'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@celados/glaze/tabs'
import {
	brand,
	colors,
	font,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { Listbox, ListboxItem } from '@ui-sdk/solid/listbox'
import { createEffect, createSignal, For, Show } from 'solid-js'

import { clock, Cover, createInView, text } from './shared'

type Track = {
	id: string
	title: string
	artist: string
	secs: number
	hue: number
}

const albumTracks: Track[] = [
	{
		id: 'sh-1',
		title: 'Harbour Bell',
		artist: 'The Low Orchard',
		secs: 214,
		hue: 210,
	},
	{
		id: 'sh-2',
		title: 'Kelp Forest',
		artist: 'The Low Orchard',
		secs: 251,
		hue: 210,
	},
	{
		id: 'sh-3',
		title: 'Undertow',
		artist: 'The Low Orchard',
		secs: 228,
		hue: 210,
	},
	{
		id: 'sh-4',
		title: 'Gull Song',
		artist: 'The Low Orchard',
		secs: 187,
		hue: 210,
	},
	{
		id: 'sh-5',
		title: 'Salt on the Window',
		artist: 'The Low Orchard',
		secs: 302,
		hue: 210,
	},
	{
		id: 'sh-6',
		title: 'Brine',
		artist: 'The Low Orchard',
		secs: 166,
		hue: 210,
	},
	{
		id: 'sh-7',
		title: 'Pier at Dusk',
		artist: 'The Low Orchard',
		secs: 274,
		hue: 210,
	},
	{
		id: 'sh-8',
		title: 'Lantern Rowing',
		artist: 'The Low Orchard',
		secs: 339,
		hue: 210,
	},
]

const queueTracks: Track[] = [
	{
		id: 'q-1',
		title: 'Glass Meridian',
		artist: 'Noor Sato',
		secs: 236,
		hue: 28,
	},
	{
		id: 'q-2',
		title: 'Copper Weather',
		artist: 'Field Hymnal',
		secs: 262,
		hue: 140,
	},
	{ id: 'q-3', title: 'Slow Comet', artist: 'Ada Rune', secs: 198, hue: 330 },
	{
		id: 'q-4',
		title: 'Tin Can Telephone',
		artist: 'The Marigolds',
		secs: 171,
		hue: 75,
	},
	{
		id: 'q-5',
		title: 'Overpass Choir',
		artist: 'Sable Junction',
		secs: 289,
		hue: 250,
	},
	{
		id: 'q-6',
		title: 'Weathervane',
		artist: 'Holm & Ash',
		secs: 223,
		hue: 175,
	},
]

const playedTracks: Track[] = [
	{ id: 'p-1', title: 'Paper Kite', artist: 'Hollis June', secs: 205, hue: 55 },
	{ id: 'p-2', title: 'Sundial', artist: 'Marta Kell', secs: 244, hue: 12 },
	{
		id: 'p-3',
		title: 'Lemon Grove Static',
		artist: 'Cassette Coast',
		secs: 218,
		hue: 95,
	},
	{
		id: 'p-4',
		title: 'Orbital Lullaby',
		artist: 'Fen Okoye',
		secs: 312,
		hue: 230,
	},
]

const everyTrack = [...albumTracks, ...queueTracks, ...playedTracks]

const s = stylex.create({
	player: {
		display: 'flex',
		flexDirection: 'column',
		gap: 14,
		alignSelf: 'stretch',
		justifySelf: 'stretch',
		minWidth: 0,
		minHeight: 0,
	},
	head: { display: 'flex', alignItems: 'center', gap: 16 },
	headStack: { gap: 4 },
	kicker: { fontSize: typography.fontSize3, color: colors.mutedForeground },
	title: {
		fontSize: typography.fontSize8,
		lineHeight: 1.05,
		fontVariationSettings: font.semibold,
		letterSpacing: typography.letterSpacing8,
	},
	tabs: {
		display: 'flex',
		flex: 1,
		flexDirection: 'column',
		gap: 8,
		minHeight: 0,
	},
	panel: { flex: 1, minHeight: 0 },
	area: { height: '100%' },
	tracks: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		outline: 'none',
	},
	track: {
		display: 'grid',
		gridTemplateColumns: '32px minmax(0, 1fr) auto',
		alignItems: 'center',
		gap: 12,
		height: 'auto',
		paddingBlock: 6,
		paddingInline: 10,
		backgroundColor: {
			default: 'transparent',
			':is([data-highlighted])': colors.hover,
			':is([data-selected])': colors.active,
		},
	},
	lead: {
		display: 'grid',
		placeItems: 'center',
		width: 32,
		height: 32,
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		color: {
			default: colors.mutedForeground,
			// Brand ink for text (the accent itself is a fill color, 2.4:1
			// on the selected row).
			':is([role="option"][data-selected] *)': stylex.firstThatWorks(
				brand.text,
				colors.foreground,
			),
		},
	},
	now: {
		display: 'grid',
		gridTemplateColumns: '36px minmax(0, 1fr) auto',
		alignItems: 'center',
		gap: 14,
		paddingBlock: 10,
		paddingInline: '10px 14px',
		borderRadius: shape.panel,
		backgroundColor: colors.muted,
	},
	play: { borderRadius: shape.round },
	nowMain: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		minWidth: 0,
	},
	nowLine: {
		display: 'flex',
		alignItems: 'baseline',
		gap: 8,
		minWidth: 0,
	},
})

function TrackList(props: {
	label: string
	tracks: Track[]
	current: string
	playing: boolean
	numbered?: boolean
	onPick: (id: string) => void
}) {
	const look = listboxStyle()
	return (
		<ScrollArea styles={s.area}>
			<ScrollAreaViewport aria-label={props.label}>
				<ScrollAreaContent>
					<Listbox
						aria-label={props.label}
						activation="manual"
						value={props.current}
						onValueChange={(value) =>
							typeof value === 'string' && props.onPick(value)
						}
						{...stylex.attrs(s.tracks)}
					>
						<For each={props.tracks}>
							{(track, index) => (
								<ListboxItem
									value={track.id}
									label={track.title}
									{...look.item(s.track)}
								>
									<span {...stylex.attrs(s.lead)}>
										<Show
											when={track.id === props.current && props.playing}
											fallback={
												props.numbered ? (
													index() + 1
												) : (
													<Cover hue={track.hue} size={32} />
												)
											}
										>
											<IconVolume2 size={16} aria-hidden="true" />
										</Show>
									</span>
									<span {...stylex.attrs(text.stack)}>
										<span {...stylex.attrs(text.title)}>{track.title}</span>
										<span {...stylex.attrs(text.sub)}>{track.artist}</span>
									</span>
									<span {...stylex.attrs(text.mono)}>{clock(track.secs)}</span>
								</ListboxItem>
							)}
						</For>
					</Listbox>
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar orientation="vertical" />
		</ScrollArea>
	)
}

/** Tabs over three lists, with live progress. */
export default function NowPlaying() {
	const view = createInView()
	const [current, setCurrent] = createSignal('sh-3')
	const [elapsed, setElapsed] = createSignal(71)
	const [playing, setPlaying] = createSignal(false)
	const track = () =>
		everyTrack.find((item) => item.id === current()) ?? albumTracks[0]
	const done = () => elapsed() >= track().secs
	const sounding = () => playing() && !done()

	createEffect(
		() => sounding() && view.inView(),
		(running) => {
			if (!running) return
			const timer = setInterval(() => setElapsed((value) => value + 1), 1000)
			return () => clearInterval(timer)
		},
	)

	const pick = (id: string) => {
		setCurrent(id)
		setElapsed(0)
		setPlaying(true)
	}
	const toggle = () => {
		if (done()) {
			setElapsed(0)
			setPlaying(true)
		} else setPlaying((value) => !value)
	}

	return (
		<div ref={view.ref} {...stylex.attrs(s.player)}>
			<header {...stylex.attrs(s.head)}>
				<Cover hue={210} size={92} title="Saltwater Hymns" />
				<div {...stylex.attrs(text.stack, s.headStack)}>
					<span {...stylex.attrs(s.kicker)}>Album</span>
					<span {...stylex.attrs(s.title)}>Saltwater Hymns</span>
					<span {...stylex.attrs(text.sub)}>
						The Low Orchard · 2026 · 8 songs, 32 min
					</span>
				</div>
			</header>
			<Tabs defaultValue="album" styles={s.tabs}>
				<TabsList aria-label="Track lists">
					<TabsTab value="album" label="Album" />
					<TabsTab value="next" label="Up next" />
					<TabsTab value="played" label="Played" />
				</TabsList>
				<TabsPanel value="album" styles={s.panel}>
					<TrackList
						label="Album tracks"
						tracks={albumTracks}
						numbered
						current={current()}
						playing={sounding()}
						onPick={pick}
					/>
				</TabsPanel>
				<TabsPanel value="next" styles={s.panel}>
					<TrackList
						label="Up next"
						tracks={queueTracks}
						current={current()}
						playing={sounding()}
						onPick={pick}
					/>
				</TabsPanel>
				<TabsPanel value="played" styles={s.panel}>
					<TrackList
						label="Recently played"
						tracks={playedTracks}
						current={current()}
						playing={sounding()}
						onPick={pick}
					/>
				</TabsPanel>
			</Tabs>
			<div {...stylex.attrs(s.now)}>
				<button
					type="button"
					aria-label={sounding() ? 'Pause' : 'Play'}
					onClick={toggle}
					{...button({ iconOnly: true }, s.play)}
				>
					<Show
						when={sounding()}
						fallback={<IconPlay {...buttonStyle().icon()} />}
					>
						<IconPause {...buttonStyle().icon()} />
					</Show>
				</button>
				<div {...stylex.attrs(s.nowMain)}>
					<div {...stylex.attrs(s.nowLine)}>
						<span {...stylex.attrs(text.title)}>{track().title}</span>
						<span {...stylex.attrs(text.sub)}>{track().artist}</span>
					</div>
					<Progress
						value={Math.min(elapsed(), track().secs)}
						max={track().secs}
						aria-label="Playback position"
						getValueLabel={(value) =>
							`${clock(value ?? 0)} of ${clock(track().secs)}`
						}
					>
						<ProgressTrack>
							<ProgressIndicator />
						</ProgressTrack>
					</Progress>
				</div>
				<span {...stylex.attrs(text.mono)}>
					{clock(Math.min(elapsed(), track().secs))} / {clock(track().secs)}
				</span>
			</div>
		</div>
	)
}
