import type { JSX } from '@solidjs/web'

import {
	createEffect,
	createMemo,
	For,
	merge,
	omit,
	onCleanup,
	Show,
} from 'solid-js'

import type { TocItem, TocOptions, TocState } from '../primitives/toc'
import type { StyleArg } from '../stylex/compose'
import type { TocStyleOptions } from '../stylex/toc'

import { attachToc, type TocMotion } from '../motion/fluid/toc'
import { createToc, tocLevel, tocMinDepth } from '../primitives/toc'
import { mergeStyle } from '../stylex/compose'
import { tocStyle, tocStyleList } from '../stylex/toc'
import { motion } from './motion'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaViewport,
} from './scroll-area'
import { createTooltipController, Tooltip, TooltipContent } from './tooltip'

// The table of contents, Fluid Functionalism's TableOfContents on the four
// public layers: `primitives/toc` (the scroll spy and the click that goes to a
// section), `stylex/toc` (the rail, the bars and the magnified list),
// `motion/toc` (the open state, the magnification and the mark), with
// ScrollArea for a list cut to its view and Tooltip for a label cut short.
// No private glue: an app composes the same from those layers.

/** A row's link, as the rows render it. */
const ROW_LINK = 'a[data-slot="toc-link"]'
/** UI SDK's tooltip delay: how long a pointer rests on a cut label before it shows whole. */
const TOOLTIP_DELAY = 600
/** A tooltip that closed this recently opens on the next row at once (FF's skip-delay grouping). */
const TOOLTIP_SKIP = 300

type TocOwn = {
	/** The sections, in page order: `{ id, label, depth? }` (`createHeadings` reads them off a container). */
	items: readonly TocItem[]
	/**
	 * The margin the rail sits in. Bars line up on that edge, the list opens
	 * toward the text and the tooltip moves to the text side; labels stay
	 * left-aligned and levels still indent from the left. Defaults to `'left'`.
	 */
	side?: 'left' | 'right'
	/**
	 * The current section, when the app tracks it itself: an id, or `null` for
	 * none. Omitted, the Toc follows the scroll.
	 */
	activeId?: string | null
	/**
	 * Called when the current section changes: the scroll reached another one,
	 * or a link was followed (in the frame the scroll is read, ahead of the
	 * render).
	 */
	onActiveChange?: (id: string | null) => void
	/** Pins the rail and list to one density step; omitted, they follow the size theme. */
	size?: TocStyleOptions['size']
	/** Extra class name(s) on the `<nav>` host. */
	class?: string
	/** Inline style on the `<nav>` host, merged after Glaze's: place the rail here (`position: fixed`, …). */
	style?: JSX.CSSProperties
	/** StyleX overrides on the `<nav>` host, composed after Glaze's: place the rail here. */
	styles?: StyleArg
	/**
	 * Swap the `<nav>` host element while keeping Glaze's attributes and children
	 * (e.g. `render={(props) => <aside {...props} />}`).
	 */
	render?: (props: JSX.HTMLAttributes<HTMLElement>) => JSX.Element
}

/**
 * Native attributes and handlers land on the `<nav>` host, named "Table of
 * contents" unless `aria-label` or `aria-labelledby` is passed. Content is
 * driven by `items` (`children` is withheld; free-form layouts compose
 * `@celados/glaze/primitives/toc`, `stylex/toc` and `motion/toc`).
 */
export type TocProps = Omit<
	JSX.HTMLAttributes<HTMLElement>,
	keyof TocOwn | 'children'
> &
	TocOwn

/** The tooltip a row shows its whole label in, while that label is cut short in the open list. */
type RowTooltip = {
	show: (link: HTMLElement, label: string, now: boolean) => void
	hide: () => void
}

/** One row: the link, the bar drawn small and the label in the open list. */
function TocRow(props: {
	item: TocItem
	index: () => number
	level: () => 1 | 2 | 3
	current: () => boolean
	side: () => 'left' | 'right'
	tooltip: RowTooltip
	onNavigate: (event: MouseEvent, id: string) => void
}) {
	// A boolean per row: a new current section re-renders 2 rows.
	const current = createMemo(() => props.current())
	const look = createMemo(() =>
		tocStyle({
			side: props.side(),
			level: props.level(),
			index: props.index(),
			current: current(),
		}),
	)
	return (
		<li {...look().item()}>
			<a
				href={`#${props.item.id}`}
				data-slot="toc-link"
				data-fluid-hover-index={props.index()}
				aria-current={current() ? 'location' : undefined}
				{...look().link()}
				onClick={(event) => props.onNavigate(event, props.item.id)}
				onPointerEnter={(event) =>
					props.tooltip.show(event.currentTarget, props.item.label, false)
				}
				onPointerLeave={() => props.tooltip.hide()}
				onFocus={(event) => {
					if (event.currentTarget.matches(':focus-visible'))
						props.tooltip.show(event.currentTarget, props.item.label, true)
				}}
				onBlur={() => props.tooltip.hide()}
			>
				<span aria-hidden="true" data-slot="toc-bar" {...look().bar()} />
				<span data-slot="toc-label" {...look().label()}>
					<span data-slot="toc-text" {...look().text()}>
						{props.item.label}
					</span>
					<span aria-hidden="true" {...look().ghost()}>
						{props.item.label}
					</span>
				</span>
			</a>
		</li>
	)
}

/**
 * The sections of a page as a rail of short bars in its margin, one per
 * heading, shorter for each level down, with the section being read drawn
 * darker. A mouse resting on the rail (or keyboard focus landing in it) opens
 * it into the list of headings, the rail magnified on the menus' surface; a
 * link scrolls to its section.
 *
 * The bars and the labels are the same links, so Tab and a screen reader reach
 * every section while the rail is closed, and nothing mounts on hover. Place
 * the rail in the page margin with `styles` or `style` (`position: fixed`,
 * 24px from the side, centered on the view's height).
 */
export function Toc(props: TocProps) {
	const rest = omit(
		props,
		'items',
		'side',
		'activeId',
		'onActiveChange',
		'size',
		'class',
		'style',
		'styles',
		'render',
		'ref',
	)
	const side = () => props.side ?? 'left'
	const ids = createMemo(() => props.items.map((item) => item.id))
	const minDepth = createMemo(() => tocMinDepth(props.items))

	let rail: TocMotion | null = null
	const indexOf = (id: string | null) => (id === null ? -1 : ids().indexOf(id))
	const spied = (id: string | null) => {
		// The mark leaves now: the render this asks for comes after.
		if (props.activeId === undefined) rail?.aim(indexOf(id))
		props.onActiveChange?.(id)
	}
	const options: TocOptions = {
		ids,
		activeId: () => props.activeId,
		// The spy runs only when it has someone to tell: an uncontrolled Toc, or
		// an app listening.
		get onActiveChange() {
			return props.activeId === undefined || props.onActiveChange
				? spied
				: undefined
		},
	}
	const toc: TocState = createToc(options)
	const activeIndex = createMemo(() => indexOf(toc.activeId()))
	createEffect(
		() => activeIndex(),
		(index) => {
			rail?.aim(index)
		},
	)

	const tooltip = createTooltipController<string>()
	let navElement: HTMLElement | null = null
	const attach = motion((nav: HTMLElement) => {
		navElement = nav
		rail = attachToc(nav, {
			highlight: tocStyle({ side: side() }).highlight(),
			scroller: toc.scroller,
			onOpenChange: (open) => {
				if (!open) {
					rowTooltip.hide()
					return
				}
				// The row reached before the list opened (keyboard focus that opened
				// it, or a pointer resting there) had no open list to show a cut
				// label in: it waits the tooltip delay, for the list to spread.
				const reached =
					nav.querySelector<HTMLElement>(`${ROW_LINK}:focus-visible`) ??
					nav.querySelector<HTMLElement>(`${ROW_LINK}:hover`)
				const label = reached?.querySelector('[data-slot="toc-text"]')
				if (reached && label?.textContent)
					rowTooltip.show(reached, label.textContent, false)
			},
		})
		rail.aim(activeIndex())
		return () => {
			rail?.destroy()
			rail = null
		}
	}, side)

	const look = createMemo(() =>
		tocStyle({ size: props.size, side: side(), count: props.items.length }),
	)
	const navAttrs = () => look().nav(props.styles)

	// One tooltip for every row, opened from the row it names: a label cut
	// short in the open list shows whole on the text side. The label is the
	// link's own name already, so the tooltip only draws it (no ARIA of its
	// own). It waits UI SDK's tooltip delay for a pointer, unless it is open
	// on another row, and opens at once for keyboard focus.
	let tooltipTimer = 0
	let tooltipClosedAt = -Infinity
	onCleanup(() => clearTimeout(tooltipTimer))
	const rowTooltip: RowTooltip = {
		show(link, label, now) {
			clearTimeout(tooltipTimer)
			const text = link.querySelector<HTMLElement>('[data-slot="toc-text"]')
			const cut = !!text && text.scrollWidth > text.clientWidth + 0.5
			if (!cut || !navElement?.hasAttribute('data-open')) {
				tooltip.close()
				return
			}
			const open = () => void tooltip.open({ payload: label, anchor: link })
			// Moving on from a row whose tooltip just showed skips the wait.
			if (
				now ||
				tooltip.isOpen() ||
				performance.now() - tooltipClosedAt < TOOLTIP_SKIP
			)
				open()
			else tooltipTimer = window.setTimeout(open, TOOLTIP_DELAY)
		},
		hide() {
			clearTimeout(tooltipTimer)
			if (tooltip.isOpen()) tooltipClosedAt = performance.now()
			tooltip.close()
		},
	}

	const navigate = (event: MouseEvent, id: string) => {
		if (!toc.navigate(event, id)) return
		// A pick is done with the list: it closes, and its tooltip with it.
		rail?.pick()
		rowTooltip.hide()
	}

	const ariaLabel = () =>
		props['aria-label'] ??
		(props['aria-labelledby'] === undefined ? 'Table of contents' : undefined)

	const body = () => (
		<>
			<div data-slot="toc-panel" {...look().panel()}>
				<div aria-hidden="true" data-slot="toc-surface" {...look().surface()} />
				<ScrollArea styles={tocStyleList().scroll}>
					<ScrollAreaViewport fade="vertical" styles={tocStyleList().viewport}>
						<ScrollAreaContent>
							<ul data-slot="toc-list" {...look().list()}>
								<For each={props.items}>
									{(item, index) => (
										<TocRow
											item={item}
											index={index}
											level={() => tocLevel(item.depth, minDepth())}
											current={() => toc.isActive(item.id)}
											side={side}
											tooltip={rowTooltip}
											onNavigate={navigate}
										/>
									)}
								</For>
							</ul>
						</ScrollAreaContent>
					</ScrollAreaViewport>
				</ScrollArea>
			</div>
			<Tooltip controller={tooltip}>
				<TooltipContent<string>
					side={side() === 'left' ? 'right' : 'left'}
					styles={tocStyleList().tooltip}
				>
					{(state) => state.payload ?? ''}
				</TooltipContent>
			</Tooltip>
		</>
	)

	const hostProps = merge(rest, {
		get ref() {
			return [props.ref, attach]
		},
		get 'aria-label'() {
			return ariaLabel()
		},
		get 'data-slot'() {
			return 'toc'
		},
		get 'data-side'() {
			return side()
		},
		get class() {
			return [navAttrs().class, props.class] as unknown as string
		},
		get style() {
			return mergeStyle(navAttrs().style, props.style)
		},
		get children() {
			return body()
		},
	})

	return (
		<Show when={props.items.length > 0}>
			<Show
				when={props.render}
				keyed
				fallback={
					<nav
						{...rest}
						ref={[props.ref, attach]}
						aria-label={ariaLabel()}
						data-slot="toc"
						data-side={side()}
						{...navAttrs()}
						class={[navAttrs().class, props.class]}
						style={mergeStyle(navAttrs().style, props.style)}
					>
						{body()}
					</nav>
				}
			>
				{(render) => render(hostProps as JSX.HTMLAttributes<HTMLElement>)}
			</Show>
		</Show>
	)
}

export {
	createHeadings,
	createToc,
	tocLevel,
	tocMinDepth,
} from '../primitives/toc'
export type {
	TocHeadingsOptions,
	TocItem,
	TocOptions,
	TocState,
} from '../primitives/toc'
