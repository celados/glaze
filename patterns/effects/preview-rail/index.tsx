import type { JSX } from '@solidjs/web'

import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import {
	children,
	createEffect,
	createMemo,
	createSignal,
	For,
	Show,
	untrack,
} from 'solid-js'

import { attachPreviewPosition, attachPreviewTick } from './motion'
import { previewRailStyles as s } from './styles'
export interface PreviewRailItem {
	id: string
	label: string
	ariaLabel?: string
	description?: JSX.Element
	href?: string
	target?: '_blank' | '_self' | '_parent' | '_top'
	rel?: string
}
type Part =
	| 'root'
	| 'rail'
	| 'item'
	| 'tick'
	| 'previewContainer'
	| 'preview'
	| 'card'
	| 'title'
	| 'description'
export interface PreviewRailProps {
	items: PreviewRailItem[]
	label?: string
	orientation?: 'vertical' | 'horizontal'
	activeId?: string
	defaultActiveId?: string
	onActiveChange?: (id: string) => void
	onItemSelect?: (item: PreviewRailItem) => void
	renderPreview?: (item: PreviewRailItem) => JSX.Element
	showPreview?: boolean
	previewSide?: 'before' | 'after'
	highlightActive?: boolean
	itemSize?: number
	children?: JSX.Element
	class?: string
	railClassName?: string
	previewContainerClassName?: string
	previewClassName?: string
	styles?: stylex.StyleXStyles
	partStyles?: Partial<Record<Part, stylex.StyleXStyles>>
}
export function PreviewRail(props: PreviewRailProps) {
	const [internal, setInternal] = createSignal(
			untrack(() => props.defaultActiveId ?? props.items[0]?.id ?? ''),
		),
		[hovered, setHovered] = createSignal<string | null>(null),
		[pinned, setPinned] = createSignal<string | null>(null),
		[focused, setFocused] = createSignal<string | null>(null)
	let root: HTMLDivElement | undefined,
		gesture: { pointerType: string; state: boolean } | null = null
	const contact = new Set<number>(),
		horizontal = createMemo(() => props.orientation === 'horizontal'),
		before = createMemo(() => props.previewSide === 'before'),
		orientation = () => (horizontal() ? 'horizontal' : 'vertical'),
		selected = () =>
			props.items.some((item) => item.id === (props.activeId ?? internal()))
				? (props.activeId ?? internal())
				: (props.items[0]?.id ?? ''),
		displayed = () => hovered() ?? pinned() ?? focused() ?? '',
		highlighted = () =>
			displayed() || (props.highlightActive ? selected() : ''),
		displayedIndex = () =>
			props.items.findIndex((item) => item.id === highlighted()),
		template = () =>
			props.items.length
				? `repeat(${props.items.length}, ${props.itemSize ?? 24}px)`
				: undefined
	const activePreview = createMemo(() =>
		props.items.find((item) => item.id === displayed()),
	)
	const childContent = children(() => props.children)
	const position = motion<HTMLDivElement>(attachPreviewPosition)
	createEffect(
		() => pinned() !== null,
		(open) => {
			if (!open) return
			const key = (event: KeyboardEvent) => {
					if (event.key === 'Escape') setPinned(null)
				},
				outside = (event: PointerEvent) => {
					if (event.target instanceof Node && !root?.contains(event.target))
						setPinned(null)
				}
			window.addEventListener('keydown', key)
			window.addEventListener('pointerdown', outside, true)
			return () => {
				window.removeEventListener('keydown', key)
				window.removeEventListener('pointerdown', outside, true)
			}
		},
	)
	const rootAttrs = () =>
		stylex.props(
			s.root,
			horizontal() ? s.horizontal : s.vertical,
			props.styles,
			props.partStyles?.root,
		)
	return (
		<div
			ref={[
				(element) => {
					root = element
				},
				position,
			]}
			data-slot="preview-rail"
			data-preview-id={displayed()}
			data-orientation={orientation()}
			data-preview-side={props.previewSide ?? 'after'}
			onFocusOut={(event) => {
				if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
					setFocused(null)
					setPinned(null)
				}
			}}
			{...rootAttrs()}
			class={[rootAttrs().class, props.class]}
		>
			<nav
				aria-label={props.label ?? 'Section navigation'}
				onPointerLeave={(event) => {
					const arrivedInContact = contact.delete(event.pointerId)
					if (!arrivedInContact && event.pointerType !== 'touch')
						setHovered(null)
				}}
				{...stylex.props(
					s.rail,
					horizontal() ? s.railHorizontal : s.railVertical,
					props.partStyles?.rail,
					horizontal() ? s.columns(template()) : s.rows(template()),
				)}
				class={[
					stylex.props(
						s.rail,
						horizontal() ? s.railHorizontal : s.railVertical,
						props.partStyles?.rail,
						horizontal() ? s.columns(template()) : s.rows(template()),
					).class,
					props.railClassName,
				]}
			>
				<For each={props.items} keyed={(item) => item.id}>
					{(item, index) => {
						const highlightedItem = createMemo(
								() => item().id === highlighted(),
							),
							distance = () =>
								displayedIndex() < 0
									? Infinity
									: Math.abs(index() - displayedIndex()),
							scale = () =>
								highlightedItem()
									? 1
									: distance() === 1
										? 0.68
										: distance() === 2
											? 0.44
											: 0.25,
							tick = motion<HTMLSpanElement>(attachPreviewTick),
							attrs = () =>
								stylex.props(
									s.item,
									horizontal() ? s.itemHorizontal : s.itemVertical,
									props.partStyles?.item,
									horizontal()
										? s.widthOf(`${props.itemSize ?? 24}px`)
										: s.heightOf(`${props.itemSize ?? 24}px`),
								),
							// Two explicit elements rather than dynamic(): a dynamic() tag with
							// spread attributes allocated different hydration ids on the server
							// and the client, so the tick never hydrated (Hydration key miss).
							shared = {
								'data-slot': 'preview-rail-item',
								get 'aria-label'() {
									return item().ariaLabel ?? item().label
								},
								get 'aria-current'() {
									return item().id === selected()
										? item().href
											? 'page'
											: 'location'
										: undefined
								},
								onPointerEnter: (event: PointerEvent) => {
									if (event.pointerType !== 'touch' && event.buttons === 0) {
										contact.delete(event.pointerId)
										setHovered(item().id)
									} else contact.add(event.pointerId)
								},
								onPointerDown: (event: PointerEvent) => {
									gesture = {
										pointerType: event.pointerType,
										state: pinned() === item().id,
									}
									setFocused(null)
								},
								onPointerCancel: () => {
									gesture = null
								},
								onKeyDown: () => {
									gesture = null
								},
								onFocus: (event: FocusEvent) => {
									if (
										(event.currentTarget as HTMLElement).matches(
											':focus-visible',
										)
									)
										setFocused(item().id)
								},
								onClick: (event: MouseEvent) => {
									const spent = gesture
									gesture = null
									if (spent && spent.pointerType !== 'mouse') {
										if (item().href && !spent.state) {
											event.preventDefault()
											setPinned(item().id)
											return
										}
										setPinned(item().id)
									}
									if (props.activeId === undefined) setInternal(item().id)
									props.onActiveChange?.(item().id)
									props.onItemSelect?.(item())
								},
							},
							Tick = () => (
								<span
									ref={(element) => tick(element)}
									data-slot="preview-rail-tick"
									aria-hidden="true"
									data-scale={scale()}
									data-orientation={orientation()}
									{...stylex.props(
										s.tick,
										horizontal() ? s.tickHorizontal : s.tickVertical,
										highlightedItem() && s.highlighted,
										props.partStyles?.tick,
									)}
								/>
							)
						return (
							<Show
								when={item().href}
								fallback={
									<button type="button" {...shared} {...attrs()}>
										<Tick />
									</button>
								}
							>
								{(href) => (
									<a
										href={href()}
										target={item().target}
										rel={
											item().rel ??
											(item().target === '_blank'
												? 'noreferrer noopener'
												: undefined)
										}
										{...shared}
										{...attrs()}
									>
										<Tick />
									</a>
								)}
							</Show>
						)
					}}
				</For>
			</nav>
			<Show when={props.showPreview ?? true}>
				<div
					aria-hidden="true"
					{...stylex.props(
						s.previewContainer,
						horizontal()
							? s.containerHorizontal
							: [
									s.containerVertical,
									before() ? s.containerBefore : s.containerAfter,
								],
						props.partStyles?.previewContainer,
						horizontal() ? s.columns(template()) : s.rows(template()),
					)}
					class={[
						stylex.props(
							s.previewContainer,
							horizontal()
								? s.containerHorizontal
								: [
										s.containerVertical,
										before() ? s.containerBefore : s.containerAfter,
									],
							props.partStyles?.previewContainer,
							horizontal() ? s.columns(template()) : s.rows(template()),
						).class,
						props.previewContainerClassName,
					]}
				>
					<For each={props.items} keyed={(item) => item.id}>
						{(item) => (
							<div
								data-preview-slot={item().id}
								{...stylex.props(
									s.slot,
									horizontal() && s.slotHorizontal,
									horizontal()
										? s.widthOf(`${props.itemSize ?? 24}px`)
										: s.heightOf(`${props.itemSize ?? 24}px`),
								)}
							/>
						)}
					</For>
					<Show when={activePreview()}>
						{(item) => (
							<div
								data-preview-surface
								{...stylex.props(
									s.previewShell,
									horizontal() ? s.previewHorizontal : s.previewVertical,
									before() && !horizontal() && s.previewBefore,
									props.partStyles?.preview,
								)}
								class={[
									stylex.props(
										s.previewShell,
										horizontal() ? s.previewHorizontal : s.previewVertical,
										before() && !horizontal() && s.previewBefore,
										props.partStyles?.preview,
									).class,
									props.previewClassName,
								]}
							>
								<div data-preview-content {...stylex.props(s.previewContent)}>
									{props.renderPreview ? (
										props.renderPreview(item())
									) : (
										<div
											data-slot="preview-rail-card"
											{...stylex.props(s.card, props.partStyles?.card)}
										>
											<p
												data-slot="preview-rail-title"
												{...stylex.props(s.title, props.partStyles?.title)}
											>
												{item().label}
											</p>
											<Show when={item().description}>
												<div
													data-slot="preview-rail-description"
													{...stylex.props(
														s.description,
														props.partStyles?.description,
													)}
												>
													{item().description}
												</div>
											</Show>
										</div>
									)}
								</div>
							</div>
						)}
					</Show>
				</div>
			</Show>
			<Show when={childContent()}>
				<div {...stylex.props(s.children)}>{childContent()}</div>
			</Show>
		</div>
	)
}
