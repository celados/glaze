import {
	Virtualizer,
	elementScroll,
	observeElementOffset,
	observeElementRect,
	type VirtualItem,
} from '@tanstack/virtual-core'
import { animate, type AnimationPlaybackControls } from 'motion'

import { easeOut, panelSpring } from '../../shared/presets'
import { masonryMetrics, type InfiniteMasonryKey } from './utils'
export interface MasonryOptions {
	count: number
	getItemKey: (index: number) => InfiniteMasonryKey
	estimateSize: (index: number) => number
	gap: number
	maxColumns: number
	minColumnWidth: number
	overscan: number
}
export interface MasonrySnapshot {
	items: VirtualItem[]
	total: number
	width: number
	columns: number
	columnWidth: number
	lastVisibleIndex: number
}
/**
 * Framework-neutral adapter; lifecycle follows TanStack's official React
 * adapter (_didMount/_willUpdate).
 */
export function createMasonryController(
	scroll: HTMLElement,
	content: HTMLElement,
	initial: MasonryOptions,
	onChange: (snapshot: MasonrySnapshot) => void,
) {
	let options = initial,
		metrics = masonryMetrics(
			content.getBoundingClientRect().width,
			options.gap,
			options.maxColumns,
			options.minColumnWidth,
		),
		disposed = false
	const publish = () => {
		if (disposed) return
		const items = virtualizer.getVirtualItems(),
			end =
				(virtualizer.scrollOffset ?? 0) + (virtualizer.scrollRect?.height ?? 0)
		onChange({
			...metrics,
			items,
			total: virtualizer.getTotalSize(),
			lastVisibleIndex: items.reduce(
				(last, item) => (item.start < end ? Math.max(last, item.index) : last),
				-1,
			),
		})
	}
	const config = () => ({
		count: options.count,
		getScrollElement: () => scroll,
		getItemKey: options.getItemKey,
		estimateSize: options.estimateSize,
		gap: options.gap,
		lanes: metrics.columns,
		overscan: options.overscan * metrics.columns,
		observeElementRect,
		observeElementOffset,
		scrollToFn: elementScroll,
		onChange: publish,
	})
	const virtualizer = new Virtualizer<HTMLElement, HTMLElement>(config()),
		dispose = virtualizer._didMount()
	const update = (next: MasonryOptions) => {
		if (disposed) return
		options = next
		metrics = masonryMetrics(
			content.getBoundingClientRect().width,
			options.gap,
			options.maxColumns,
			options.minColumnWidth,
		)
		virtualizer.setOptions(config())
		virtualizer._willUpdate()
		publish()
	}
	const observer = new ResizeObserver((entries) => {
		const width = entries[0]?.contentRect.width ?? 0
		if (width === metrics.width) return
		metrics = masonryMetrics(
			width,
			options.gap,
			options.maxColumns,
			options.minColumnWidth,
		)
		virtualizer.setOptions(config())
		virtualizer._willUpdate()
		publish()
	})
	observer.observe(content)
	virtualizer._willUpdate()
	publish()
	return {
		update,
		measure: (element: HTMLElement | null) => {
			if (!disposed) virtualizer.measureElement(element)
		},
		dispose: () => {
			disposed = true
			observer.disconnect()
			dispose()
		},
	}
}
export function attachMasonryReveal(
	element: HTMLElement,
	options: { reveal: boolean; lane: number },
) {
	const reduced = matchMedia('(prefers-reduced-motion: reduce)')
	let animation: AnimationPlaybackControls | undefined
	const snap = () => {
		animation?.stop()
		animation = animate(element, { opacity: 1, y: 0 }, { duration: 0 })
	}
	if (options.reveal && !reduced.matches) {
		animation = animate(
			element,
			{ opacity: [0, 1], y: [12, 0] },
			{
				...panelSpring,
				delay: Math.min(options.lane, 3) * 0.04,
				opacity: { duration: 0.2, ease: easeOut },
			},
		)
	}
	const policy = () => {
		if (reduced.matches) snap()
	}
	reduced.addEventListener('change', policy)
	return () => {
		reduced.removeEventListener('change', policy)
		animation?.stop()
	}
}
