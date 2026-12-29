import * as stylex from '@stylexjs/stylex'
import { createSignal, createEffect, onCleanup, For } from 'solid-js'

import { BloomMenu } from '../../patterns/blocks/bloom-menu'
import {
	DynamicIsland,
	DynamicIslandView,
} from '../../patterns/blocks/dynamic-island'
import { attachIslandEqualizer } from '../../patterns/blocks/dynamic-island/motion'
import { InfiniteMasonry } from '../../patterns/blocks/infinite-masonry'
import { NumberTicker } from '../../patterns/effects/text-motion'
import {
	IconMusic,
	IconPhone,
	IconPhoneOff,
	IconTimer,
} from '../../src/components/icons'
import { motion } from '../../src/components/motion'
import { button } from '../../src/stylex/button'
import { previewStyles as p } from './final-blocks-preview.stylex'
import { createItems, PAGE_SIZE, MAX_ITEMS } from './gallery-data'
export function BloomMenuPreview() {
	return (
		<div {...stylex.attrs(p.bloom)}>
			<BloomMenu />
		</div>
	)
}
function EqBars() {
	const ref = motion(attachIslandEqualizer)
	return (
		<span ref={ref} aria-hidden="true" {...stylex.attrs(p.equalizer)}>
			<For each={[0, 0.18, 0.09, 0.27]}>
				{(delay) => <span data-eq-delay={delay} {...stylex.attrs(p.bar)} />}
			</For>
		</span>
	)
}
const formatClock = (seconds: number) =>
	`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
export function DynamicIslandPreview() {
	const [view, setView] = createSignal<'call' | 'timer' | 'music' | null>(null),
		[seconds, setSeconds] = createSignal(154)
	createEffect(view, (value) => {
		if (value !== 'timer') return
		const id = setInterval(
			() => setSeconds((current) => (current > 0 ? current - 1 : 0)),
			1000,
		)
		return () => clearInterval(id)
	})
	return (
		<div {...stylex.attrs(p.island)}>
			<div {...stylex.attrs(p.islandZone)}>
				<DynamicIsland
					view={view()}
					compact={
						<>
							<span {...stylex.attrs(p.greenDot)} />
							<span>9:41</span>
						</>
					}
				>
					<DynamicIslandView id="call" styles={p.call}>
						<div {...stylex.attrs(p.column)}>
							<span {...stylex.attrs(p.caption)}>Incoming call</span>
							<span {...stylex.attrs(p.caller)}>Saurabh</span>
						</div>
						<div {...stylex.attrs(p.callActions)}>
							<button
								type="button"
								aria-label="Decline"
								onClick={() => setView(null)}
								{...stylex.attrs(p.callButton, p.decline)}
							>
								<IconPhoneOff {...stylex.attrs(p.icon)} />
							</button>
							<button
								type="button"
								aria-label="Accept"
								onClick={() => setView(null)}
								{...stylex.attrs(p.callButton, p.accept)}
							>
								<IconPhone {...stylex.attrs(p.icon)} />
							</button>
						</div>
					</DynamicIslandView>
					<DynamicIslandView id="timer" styles={p.timer}>
						<IconTimer {...stylex.attrs(p.timerIcon)} />
						<span {...stylex.attrs(p.caption)}>Timer</span>
						<NumberTicker
							value={seconds()}
							format={formatClock}
							startOnView={false}
							duration={0.5}
							class={stylex.attrs(p.ticker).class}
						/>
					</DynamicIslandView>
					<DynamicIslandView id="music" styles={p.timer}>
						<span {...stylex.attrs(p.musicIcon)}>
							<IconMusic {...stylex.attrs(p.icon)} />
						</span>
						<div {...stylex.attrs(p.musicCopy)}>
							<span {...stylex.attrs(p.song)}>Midnight City</span>
							<span {...stylex.attrs(p.artist)}>M83</span>
						</div>
						<EqBars />
					</DynamicIslandView>
				</DynamicIsland>
			</div>
			<div {...stylex.attrs(p.controls)}>
				<button
					type="button"
					onClick={() => setView('call')}
					{...button({ size: 'compact', variant: 'secondary' })}
				>
					Call
				</button>
				<button
					type="button"
					onClick={() => {
						setSeconds(154)
						setView('timer')
					}}
					{...button({ size: 'compact', variant: 'secondary' })}
				>
					Timer
				</button>
				<button
					type="button"
					onClick={() => setView('music')}
					{...button({ size: 'compact', variant: 'secondary' })}
				>
					Music
				</button>
				<button
					type="button"
					onClick={() => setView(null)}
					{...button({ size: 'compact', variant: 'ghost' })}
				>
					Dismiss
				</button>
			</div>
		</div>
	)
}
export function InfiniteMasonryPreview() {
	const [items, setItems] = createSignal(createItems(0, 12)),
		[loading, setLoading] = createSignal(false)
	let disposed = false,
		timer: ReturnType<typeof setTimeout> | undefined,
		finishDelay: (() => void) | undefined
	onCleanup(() => {
		disposed = true
		if (timer !== undefined) clearTimeout(timer)
		finishDelay?.()
	})
	const loadMore = async () => {
		if (loading() || items().length >= MAX_ITEMS) return
		setLoading(true)
		await new Promise<void>((resolve) => {
			finishDelay = resolve
			timer = setTimeout(resolve, 650)
		})
		if (disposed) return
		setItems((current) => {
			const count = Math.min(PAGE_SIZE, MAX_ITEMS - current.length)
			return count > 0
				? [...current, ...createItems(current.length, count)]
				: current
		})
		setLoading(false)
	}
	return (
		<div {...stylex.attrs(p.gallery)}>
			<div {...stylex.attrs(p.galleryHeader)}>
				<div>
					<p {...stylex.attrs(p.galleryTitle)}>Visual index</p>
					<p {...stylex.attrs(p.galleryCaption)}>
						Scroll to load the next page
					</p>
				</div>
				<p {...stylex.attrs(p.count)}>{items().length} items</p>
			</div>
			<InfiniteMasonry
				items={items()}
				getItemKey={(item) => item.id}
				renderItem={(item) => (
					<figure {...stylex.attrs(p.figure)}>
						<div
							{...stylex.attrs(p.imageFrame)}
							style={{ height: `${item().imageHeight}px` }}
						>
							<img
								src={item().image}
								alt={item().title}
								loading="lazy"
								sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
								{...stylex.attrs(p.image)}
							/>
						</div>
						<figcaption {...stylex.attrs(p.figcaption)}>
							<p {...stylex.attrs(p.itemTitle)}>{item().title}</p>
							<p {...stylex.attrs(p.category)}>{item().category}</p>
						</figcaption>
					</figure>
				)}
				onLoadMore={loadMore}
				hasMore={items().length < MAX_ITEMS}
				loading={loading()}
				estimateSize={(item) => item.imageHeight + 66}
				ariaLabel="Visual inspiration gallery"
				styles={p.galleryFeed}
			/>
		</div>
	)
}
