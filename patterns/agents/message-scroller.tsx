import type { JSX } from '@solidjs/web'

import { IconArrowDown } from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { button, buttonStyle } from '@celados/glaze/stylex/button'
import * as stylex from '@stylexjs/stylex'
import {
	createEffect,
	createMemo,
	createSignal,
	omit,
	Show,
	untrack,
} from 'solid-js'

import { PreviewRail } from '../effects/preview-rail'
import { messageScrollerStyles as s } from './message-scroller-styles'
import {
	attachMessageScroller,
	type MessageRailItem,
	type MessageScrollerController,
} from './message-scroller.motion'
export type MessageScrollerProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'children'
> & {
	followOutput?: boolean
	followThreshold?: number
	smooth?: boolean
	onFollowChange?: (following: boolean) => void
	/**
	 * A new user turn (`[data-slot="message"][data-from="user"]` added after
	 * mount) glides to `peek` px under the top and its reply grows beneath it
	 * without moving it; a spacer under the transcript makes that reachable
	 * while the reply is short. Once the reply fills the view, plain following
	 * takes over.
	 */
	anchorTurns?: boolean
	/** Pixels of the previous message left visible above an anchored turn. Default 16. */
	peek?: number
	/** Show a jump-to-latest button while the view is away from the end. */
	jumpToLatest?: boolean
	jumpLabel?: string
	/** The view moved to or away from the end (within `followThreshold`). */
	onAtEndChange?: (atEnd: boolean) => void
	label?: string
	busy?: boolean
	navigation?: 'rail'
	navigationLabel?: string
	viewportClassName?: string
	contentClassName?: string
	railClassName?: string
	children?: JSX.Element
	viewportRef?: JSX.Ref<HTMLElement>
	viewportProps?: Omit<
		JSX.HTMLAttributes<HTMLElement>,
		'children' | 'class' | 'ref'
	>
	contentProps?: Omit<
		JSX.HTMLAttributes<HTMLDivElement>,
		'children' | 'class' | 'ref'
	>
	partStyles?: {
		root?: stylex.StyleXStyles
		viewport?: stylex.StyleXStyles
		content?: stylex.StyleXStyles
		rail?: stylex.StyleXStyles
	}
}
export function MessageScroller(props: MessageScrollerProps) {
	let content: HTMLDivElement | undefined,
		controller: MessageScrollerController | undefined
	const [items, setItems] = createSignal<MessageRailItem[]>([]),
		[active, setActive] = createSignal(''),
		[overflowing, setOverflowing] = createSignal(false),
		[atEnd, setAtEnd] = createSignal(true),
		rail = createMemo(() => props.navigation === 'rail')
	const readConfig = () => ({
		follow: props.followOutput ?? true,
		threshold: props.followThreshold ?? 56,
		smooth: props.smooth ?? true,
		navigation: props.navigation === 'rail',
		anchorTurns: props.anchorTurns ?? false,
		peek: props.peek ?? 16,
		onFollow: props.onFollowChange,
		onAtEnd: props.onAtEndChange,
	})
	let config = untrack(readConfig)
	const attach = motion<HTMLElement>((viewport) => {
		if (!content) return () => {}
		return attachMessageScroller(viewport, content, {
			followOutput: () => config.follow,
			followThreshold: () => config.threshold,
			smooth: () => config.smooth,
			navigation: () => config.navigation,
			anchorTurns: () => config.anchorTurns,
			peek: () => config.peek,
			onAtEndChange: (value) => {
				setAtEnd(value)
				config.onAtEnd?.(value)
			},
			onFollowChange: (value) => config.onFollow?.(value),
			onRailChange: (next, id, overflow) => {
				setItems(next)
				setActive(id)
				setOverflowing(overflow)
			},
			onController: (value) => {
				controller = value
			},
		})
	})
	createEffect(readConfig, (current) => {
		config = current
		controller?.sync()
	})
	const rest = omit(
		props,
		'children',
		'class',
		'followOutput',
		'followThreshold',
		'smooth',
		'onFollowChange',
		'anchorTurns',
		'peek',
		'jumpToLatest',
		'jumpLabel',
		'onAtEndChange',
		'label',
		'busy',
		'navigation',
		'navigationLabel',
		'viewportClassName',
		'contentClassName',
		'railClassName',
		'viewportRef',
		'viewportProps',
		'contentProps',
		'partStyles',
	)
	// The branch owns one viewport; streamed rail labels never rerun its children getter.
	// It scrolls in Glaze's ScrollArea: the overlay thumb, not the platform bar;
	// with the rail, the rail is the scrollbar.
	const viewport = () => (
		<ScrollArea styles={s.frame}>
			<ScrollAreaViewport
				render={(viewportProps) => <section {...viewportProps} />}
				ref={[
					attach,
					untrack(() => props.viewportRef) as JSX.Ref<HTMLDivElement>,
				]}
				aria-label={props.label ?? 'Conversation'}
				tabindex={0}
				// Rendered as a `<section>`; the viewport part is typed as its `<div>`.
				{...(props.viewportProps as Record<string, unknown>)}
				styles={[
					s.viewport,
					props.partStyles?.viewport,
					rail() && s.viewportRail,
					rail() && overflowing() && s.viewportOverflow,
				]}
				class={props.viewportClassName}
			>
				<ScrollAreaContent>
					<div
						ref={(element) => {
							content = element
						}}
						role="log"
						aria-live="polite"
						aria-relevant="additions text"
						aria-busy={props.busy ? 'true' : 'false'}
						{...stylex.attrs(props.partStyles?.content)}
						class={[
							stylex.attrs(props.partStyles?.content).class,
							props.contentClassName,
						]}
						{...props.contentProps}
					>
						{props.children}
					</div>
				</ScrollAreaContent>
			</ScrollAreaViewport>
			<Show when={!rail()}>
				<ScrollAreaScrollbar />
			</Show>
		</ScrollArea>
	)
	return (
		<div
			data-slot="message-scroller"
			{...rest}
			{...stylex.attrs(s.root, props.partStyles?.root)}
			class={[stylex.attrs(s.root, props.partStyles?.root).class, props.class]}
		>
			<Show when={rail()} fallback={viewport()}>
				<PreviewRail
					items={overflowing() ? items() : []}
					label={props.navigationLabel ?? 'Message navigation'}
					activeId={active()}
					onItemSelect={(item) => controller?.scrollToItem(item.id)}
					previewSide="before"
					highlightActive
					itemSize={14}
					partStyles={{
						root: s.railRoot,
						previewContainer: s.previewContainer,
						preview: s.preview,
						card: s.card,
						title: s.title,
						description: s.description,
						rail: [
							s.rail,
							overflowing() ? s.railVisible : s.railHidden,
							props.partStyles?.rail,
						],
						item: s.item,
						tick: s.tick,
					}}
					railClassName={props.railClassName}
				>
					{viewport()}
				</PreviewRail>
			</Show>
			<Show when={props.jumpToLatest}>
				<div {...stylex.attrs(s.jumpRow)}>
					<button
						type="button"
						aria-label={props.jumpLabel ?? 'Scroll to latest'}
						inert={atEnd()}
						onClick={() => controller?.scrollToEnd()}
						{...button({
							variant: 'secondary',
							size: 'compact',
							iconOnly: true,
						})}
						{...stylex.attrs(s.jump, atEnd() && s.jumpHidden)}
					>
						<IconArrowDown {...buttonStyle().icon()} />
					</button>
				</div>
			</Show>
		</div>
	)
}
