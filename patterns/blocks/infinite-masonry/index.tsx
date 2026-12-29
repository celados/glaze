import type { JSX } from '@solidjs/web'

import { IconCircleAlert, IconInbox } from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import * as stylex from '@stylexjs/stylex'
import {
	createSignal,
	createMemo,
	createEffect,
	For,
	Show,
	untrack,
	onCleanup,
	type Accessor,
} from 'solid-js'

import type { InfiniteMasonryKey } from './utils'

import {
	createMasonryController,
	attachMasonryReveal,
	type MasonrySnapshot,
	type MasonryOptions,
} from './motion'
import { masonryStyles as s } from './styles'
export type { InfiniteMasonryKey } from './utils'
export interface InfiniteMasonryProps<T> {
	items: readonly T[]
	getItemKey: (item: T, index: number) => InfiniteMasonryKey
	renderItem: (item: Accessor<T>, index: Accessor<number>) => JSX.Element
	onLoadMore: () => void | Promise<void>
	hasMore: boolean
	loading?: boolean
	error?: JSX.Element
	onRetry?: () => void
	estimateSize?: (item: T, index: number) => number
	renderLoadingItem?: (index: number) => JSX.Element
	emptyState?: JSX.Element
	endState?: JSX.Element
	minColumnWidth?: number
	maxColumns?: number
	gap?: number
	overscan?: number
	prefetch?: number
	animateItems?: boolean
	ariaLabel?: string
	class?: string
	contentClassName?: string
	itemClassName?: string
	styles?: stylex.StyleXStyles
	contentStyles?: stylex.StyleXStyles
	itemStyles?: stylex.StyleXStyles
}
function ItemContent<T>(props: {
	render: InfiniteMasonryProps<T>['renderItem']
	item: Accessor<T>
	index: Accessor<number>
}) {
	const content = createMemo(() => {
		const render = props.render
		// Snapshot updates move the existing owner; only a new renderer replaces it.
		return untrack(() => render(props.item, props.index))
	})
	return <>{content()}</>
}
function LoadingItem(props: { index: number }) {
	return (
		<div
			aria-hidden="true"
			{...stylex.props(
				s.loading,
				s.loadingMin(`${144 + (props.index % 3) * 36}px`),
			)}
		>
			<div {...stylex.props(s.loadingLine, s.loadingTitle)} />
			<div {...stylex.props(s.loadingLine, s.loadingSecond)} />
			<div {...stylex.props(s.loadingLine, s.loadingThird)} />
		</div>
	)
}
function EmptyState() {
	return (
		<div {...stylex.props(s.empty)}>
			<IconInbox aria-hidden="true" {...stylex.props(s.emptyIcon)} />
			<p {...stylex.props(s.emptyTitle)}>No items yet</p>
			<p {...stylex.props(s.emptyText)}>
				New items will appear here when they become available.
			</p>
		</div>
	)
}
function Reveal(props: {
	itemKey: InfiniteMasonryKey
	lane: number
	reveal: boolean
	revealed: Set<InfiniteMasonryKey>
	children: JSX.Element
}) {
	const settings = createMemo(() => ({
		reveal: props.reveal,
		revealed: props.revealed,
		itemKey: props.itemKey,
		lane: props.lane,
	}))
	const ref = motion((element) => {
		const current = settings()
		const reveal = current.reveal && !current.revealed.has(current.itemKey)
		current.revealed.add(current.itemKey)
		return attachMasonryReveal(element, { reveal, lane: current.lane })
	})
	return <div ref={ref}>{props.children}</div>
}
export function InfiniteMasonry<T>(props: InfiniteMasonryProps<T>) {
	const [snapshot, setSnapshot] = createSignal<MasonrySnapshot>({
			items: [],
			total: 0,
			width: 0,
			columns: 1,
			columnWidth: 0,
			lastVisibleIndex: -1,
		}),
		columns = createMemo(() => snapshot().columns),
		initialCount = untrack(() => props.items.length),
		revealed = new Set<InfiniteMasonryKey>(),
		hasError = () => props.error !== undefined && props.error !== null,
		tailCount = () => (hasError() ? 1 : props.loading ? columns() : 0),
		empty = () =>
			props.items.length === 0 &&
			!props.hasMore &&
			!props.loading &&
			!hasError()
	let controller: ReturnType<typeof createMasonryController> | undefined,
		pending = false,
		disposed = false,
		lastRequest = ''
	onCleanup(() => {
		disposed = true
	})
	const read = createMemo((): MasonryOptions => {
		const items = props.items,
			getItemKey = props.getItemKey,
			estimateSize = props.estimateSize
		return {
			count: items.length + tailCount(),
			getItemKey: (index) =>
				index < items.length
					? getItemKey(items[index], index)
					: `masonry-tail-${index - items.length}`,
			estimateSize: (index) =>
				index < items.length
					? (estimateSize?.(items[index], index) ?? 240)
					: 144 + ((index - items.length) % 3) * 36,
			gap: props.gap ?? 12,
			maxColumns: props.maxColumns ?? 4,
			minColumnWidth: props.minColumnWidth ?? 208,
			overscan: props.overscan ?? 4,
		}
	})
	const load = () => {
		if (
			disposed ||
			pending ||
			hasError() ||
			props.loading ||
			!props.hasMore ||
			snapshot().lastVisibleIndex <
				Math.max(0, props.items.length - (props.prefetch ?? 3))
		)
			return
		const request = `${props.items.length}:${snapshot().lastVisibleIndex}`
		if (request === lastRequest) return
		lastRequest = request
		pending = true
		const onLoadMore = props.onLoadMore
		void Promise.resolve()
			.then(() => {
				if (!disposed) return onLoadMore()
			})
			.catch(() => {
				/* Caller owns the public error slot; a rejected load must not become an unhandled browser error. */
			})
			.finally(() => {
				pending = false
				// Re-check after the load settles, outside any tracking scope.
				if (!disposed) untrack(load)
			})
	}
	const root = motion((element) => {
		const content = element.querySelector<HTMLElement>(
			'[data-masonry-content]',
		)!
		controller = createMasonryController(
			element,
			content,
			untrack(read),
			(next) => setSnapshot(next),
		)
		return () => {
			controller?.dispose()
			controller = undefined
		}
	})
	createEffect(read, (options) => {
		controller?.update(options)
	})
	createEffect(
		() => [
			props.items.length,
			snapshot().lastVisibleIndex,
			props.loading,
			props.hasMore,
			hasError(),
			props.prefetch,
		],
		// The compute phase tracks triggers; loading reads the latest imperative state.
		() => {
			untrack(load)
		},
	)
	const rows = createMemo(() => snapshot().items.map((item) => item.key), {
		equals: (a, b) =>
			a.length === b.length && a.every((key, i) => key === b[i]),
	})
	return (
		// The feed scrolls in Glaze's ScrollArea: the frame takes the box and its
		// size (`styles`), the viewport is the scroller the controller reads.
		<ScrollArea styles={[s.root, s.frame, props.styles]} class={props.class}>
			<ScrollAreaViewport
				render={(viewport) => <section {...viewport} />}
				ref={root}
				data-infinite-masonry
				aria-label={props.ariaLabel ?? 'Infinite masonry feed'}
				aria-busy={props.loading ? 'true' : 'false'}
				styles={[s.viewport, !empty() && s.feed]}
			>
				<ScrollAreaContent>
					<Show when={empty()}>{props.emptyState ?? <EmptyState />}</Show>
					<div
						data-masonry-content
						hidden={empty()}
						{...stylex.props(
							s.content,
							props.contentStyles,
							s.heightOf(`${snapshot().total}px`),
						)}
						class={[
							stylex.props(
								s.content,
								props.contentStyles,
								s.heightOf(`${snapshot().total}px`),
							).class,
							props.contentClassName,
						]}
					>
						<For each={rows()}>
							{(key) => {
								const item = () =>
										snapshot().items.find((row) => row.key === key)!,
									index = () => item().index,
									isTail = createMemo(() => index() >= props.items.length),
									measure = motion((element) => {
										controller?.measure(element)
										return () => controller?.measure(null)
									})
								return (
									<div
										ref={measure}
										data-index={index()}
										data-masonry-key={String(key)}
										{...stylex.props(
											s.item,
											!isTail() && props.itemStyles,
											s.placed(
												`${snapshot().columnWidth}px`,
												`translate3d(${item().lane * (snapshot().columnWidth + (props.gap ?? 12))}px,${item().start}px,0)`,
											),
										)}
										class={[
											stylex.props(
												s.item,
												!isTail() && props.itemStyles,
												s.placed(
													`${snapshot().columnWidth}px`,
													`translate3d(${item().lane * (snapshot().columnWidth + (props.gap ?? 12))}px,${item().start}px,0)`,
												),
											).class,
											!isTail() && props.itemClassName,
										]}
									>
										<Show
											when={!isTail()}
											fallback={
												<Show
													when={hasError()}
													fallback={
														props.renderLoadingItem?.(
															index() - props.items.length,
														) ?? (
															<LoadingItem
																index={index() - props.items.length}
															/>
														)
													}
												>
													<div {...stylex.props(s.error)}>
														<div {...stylex.props(s.errorRow)}>
															<IconCircleAlert
																aria-hidden="true"
																{...stylex.props(s.errorIcon)}
															/>
															<p {...stylex.props(s.errorTitle)}>
																Couldn't load more
															</p>
														</div>
														<div {...stylex.props(s.errorText)}>
															{props.error}
														</div>
														<Show when={props.onRetry}>
															<button
																type="button"
																onClick={() => props.onRetry?.()}
																{...stylex.props(s.retry)}
															>
																Try again
															</button>
														</Show>
													</div>
												</Show>
											}
										>
											<Reveal
												itemKey={key}
												lane={item().lane}
												reveal={
													props.animateItems !== false &&
													index() >= initialCount
												}
												revealed={revealed}
											>
												<ItemContent
													render={props.renderItem}
													item={() => props.items[index()]}
													index={index}
												/>
											</Reveal>
										</Show>
									</div>
								)
							}}
						</For>
					</div>
					<Show
						when={!props.hasMore && props.items.length > 0 && props.endState}
					>
						<div {...stylex.props(s.end)}>{props.endState}</div>
					</Show>
					<span aria-live="polite" {...stylex.props(s.sr)}>
						{props.loading ? 'Loading more items' : null}
					</span>
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<ScrollAreaScrollbar />
		</ScrollArea>
	)
}
