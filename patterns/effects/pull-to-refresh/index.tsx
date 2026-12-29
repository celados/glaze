import { motion } from '@celados/glaze/motion'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import * as stylex from '@stylexjs/stylex'
import { createMemo, createEffect, type Element } from 'solid-js'

import { attachPullToRefresh, type PullToRefreshOptions } from './motion'
import { pullToRefreshStyles as s } from './styles'
export type { PullToRefreshStatus } from './motion'
export interface PullToRefreshProps extends Omit<
	PullToRefreshOptions,
	'onStatusChange'
> {
	children: Element
	pullingLabel?: Element
	releaseLabel?: Element
	refreshingLabel?: Element
	ariaLabel?: string
	class?: string
	styles?: stylex.StyleXStyles
	contentClass?: string
	contentStyles?: stylex.StyleXStyles
	indicatorClass?: string
	indicatorStyles?: stylex.StyleXStyles
}
// The frame takes the pull; the feed scrolls in Glaze's ScrollArea inside it.
// A pull starts only while the feed rests at the top: the content follows the
// finger with resistance, the buddy above it wakes, and past `threshold` a
// release calls `onRefresh` and holds the feed open until it settles.
export function PullToRefresh(props: PullToRefreshProps) {
	let controller: ReturnType<typeof attachPullToRefresh> | undefined
	const options = createMemo(() => ({
		onRefresh: props.onRefresh,
		refreshing: props.refreshing,
		disabled: props.disabled,
		threshold: props.threshold,
		maxPull: props.maxPull,
		holdDistance: props.holdDistance,
	}))
	createEffect(options, (next) => {
		controller?.update(next)
	})
	return (
		<section
			data-pull-to-refresh
			aria-label={props.ariaLabel ?? 'Refreshable content'}
			class={[stylex.props(s.root, props.styles).className, props.class]
				.filter(Boolean)
				.join(' ')}
			style={stylex.props(s.root, props.styles).style}
			ref={motion((element) => {
				const scroller = element.querySelector<HTMLElement>(
					'[data-refresh-scroller]',
				)!
				controller = attachPullToRefresh(element, scroller, options())
				return () => {
					controller?.dispose()
					controller = undefined
				}
			})}
		>
			<div
				data-refresh-indicator
				aria-live="polite"
				aria-atomic="true"
				class={[
					stylex.props(s.indicator, props.indicatorStyles).className,
					props.indicatorClass,
				]
					.filter(Boolean)
					.join(' ')}
				style={stylex.props(s.indicator, props.indicatorStyles).style}
			>
				<span data-refresh-buddy {...stylex.attrs(s.buddy)}>
					<svg
						data-refresh-svg
						aria-hidden="true"
						viewBox="0 0 36 36"
						{...stylex.attrs(s.svg)}
					>
						<g data-refresh-orbit {...stylex.attrs(s.orbit)}>
							<path
								d="M18 2.5a15.5 15.5 0 0 1 12.7 6.6"
								fill="none"
								stroke="currentColor"
								stroke-width="1.5"
								stroke-linecap="round"
								{...stylex.attrs(s.muted)}
							/>
							<circle
								cx="31.3"
								cy="10.2"
								r="2.2"
								{...stylex.attrs(s.fillForeground)}
							/>
						</g>
						<rect
							x="7"
							y="7"
							width="22"
							height="22"
							rx="9"
							{...stylex.attrs(s.fillForeground)}
						/>
						<g data-refresh-eyes {...stylex.attrs(s.eyes)}>
							<circle
								cx="14.2"
								cy="16"
								r="1.45"
								{...stylex.attrs(s.fillBackground)}
							/>
							<circle
								cx="21.8"
								cy="16"
								r="1.45"
								{...stylex.attrs(s.fillBackground)}
							/>
						</g>
						<path
							data-refresh-mouth="idle"
							d="M14.5 21h7"
							fill="none"
							stroke="currentColor"
							stroke-width="1.5"
							stroke-linecap="round"
							{...stylex.attrs(s.mouth)}
						/>
						<path
							data-refresh-mouth="ready"
							d="M14 20.5c1 2.4 7 2.4 8 0"
							fill="none"
							stroke="currentColor"
							stroke-width="1.5"
							stroke-linecap="round"
							{...stylex.attrs(s.mouth)}
						/>
						<circle
							data-refresh-mouth="refreshing"
							cx="18"
							cy="21"
							r="1.6"
							{...stylex.attrs(s.fillBackground)}
						/>
					</svg>
				</span>
				<span {...stylex.attrs(s.labelBox)}>
					<span data-refresh-label="pulling" {...stylex.attrs(s.label)}>
						{props.pullingLabel ?? 'Pull to refresh'}
					</span>
					<span data-refresh-label="ready" {...stylex.attrs(s.label)}>
						{props.releaseLabel ?? 'Release to refresh'}
					</span>
					<span data-refresh-label="refreshing" {...stylex.attrs(s.label)}>
						{props.refreshingLabel ?? 'Refreshing'}
					</span>
				</span>
			</div>
			<ScrollArea styles={s.scrollArea}>
				<ScrollAreaViewport data-refresh-scroller styles={s.viewport}>
					<ScrollAreaContent>
						<div
							data-refresh-content
							class={[
								stylex.props(s.content, props.contentStyles).className,
								props.contentClass,
							]
								.filter(Boolean)
								.join(' ')}
							style={stylex.props(s.content, props.contentStyles).style}
						>
							{props.children}
						</div>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar orientation="vertical" />
			</ScrollArea>
		</section>
	)
}
