import { FileThumbnail } from '@celados/glaze/file-thumbnail'
import {
	IconArrowUp,
	IconChevronDown,
	IconCornerDownRight,
	IconPencil,
	IconX,
} from '@celados/glaze/icons'
import {
	queuedMessageLabel,
	type QueuedMessage,
} from '@celados/glaze/input-message'
import { motion } from '@celados/glaze/motion'
import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { resolveSpring } from '@celados/glaze/springs'
import { toSolid, type StyleArg } from '@celados/glaze/stylex/compose'
import {
	createTooltipController,
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from '@celados/glaze/tooltip'
import * as stylex from '@stylexjs/stylex'
import {
	createEffect,
	createSignal,
	For,
	onSettled,
	Show,
	untrack,
} from 'solid-js'

import { queuedCardMarker } from './queued-stack-marker.stylex'
import { queuedStackStyles as s } from './queued-stack-styles'
import {
	bump,
	collapsedStackHeight,
	createPose,
	QUEUE_CARD_H,
	QUEUE_CARD_H_COMPACT,
	queueCardHeightAt,
	STACK_GAP,
	STACK_MAX_PEEK,
	STACK_PEEK,
	STACK_SCALE,
	trackPointer,
	watchTouchPrimary,
} from './queued-stack.motion'

// FF's QueuedStack block (registry/blocks/queued-stack.tsx): a Sonner-style
// stack of queued messages that floats above the composer. Collapsed cards
// stack (a 12px peek, 0.05 less scale a step, at most two peeks, the rest
// hidden); hover, focus or a tap on touch fans them into a list; a drag
// reorders while it is open. The gutter at the head card's left shows the
// corner-down-right marker and, once cards overflow the peeks, the total. The
// pencil or a double click edits a card back into the composer, the cross
// removes it, and Send now (when `onSteer` is given) sends it into the running
// reply.
//
// It is a pattern over `InputMessage`'s controlled queue: pass `queue` and
// `onQueueChange` to the composer and `showQueue={false}`, and wire the stack:
//
//   <InputMessage status={status()} queue={queue()} onQueueChange={setQueue}
//     showQueue={false} steer apiRef={(api) => (composer = api)} … />
//   <QueuedStack queue={queue()} onQueueChange={setQueue}
//     onEdit={edit} onRemove={remove} onSteer={(item) => composer.steer(item.id)}
//     bottom={composerHeight + 8} />
//
// Not carried over from FF: the queued-to-sent shared-layout morph.

export {
	collapsedStackHeight,
	QUEUE_CARD_H,
	QUEUE_CARD_H_COMPACT,
} from './queued-stack.motion'

type Ghost = { item: QueuedMessage; index: number }

export type QueuedStackProps = {
	queue: QueuedMessage[]
	/** Called with the reordered queue while a card is dragged between slots. */
	onQueueChange: (queue: QueuedMessage[]) => void
	/** Pulls a card back into the composer (pencil, double click, Enter). */
	onEdit: (item: QueuedMessage) => void
	/** Removes a card (cross, Delete). */
	onRemove: (item: QueuedMessage) => void
	/**
	 * Sends a card into the running reply (Send now). The button shows only when
	 * this is given; with `InputMessage`, call its `apiRef` API's `steer(item.id)`.
	 */
	onSteer?: (item: QueuedMessage) => void
	/** Send now's tooltip and accessible name. @default 'Send now' */
	steerLabel?: string
	/** The stack's group name. @default 'Queued messages' */
	listLabel?: string
	/** The gutter button's name, collapsing an open stack. @default 'Collapse queued messages' */
	collapseLabel?: string
	/** The collapse button's tooltip. @default 'Collapse' */
	collapseTooltip?: string
	/**
	 * The gutter marker's tooltip and name, given how many are queued.
	 * @default `1 queued message` / `n queued messages`
	 */
	countLabel?: (count: number) => string
	/** A card's edit button: tooltip and name. @default 'Edit' */
	editLabel?: string
	/** A card's remove button: tooltip and name. @default 'Remove' */
	removeLabel?: string
	/**
	 * A card's name, given its place and its label.
	 * @default `Queued message 1 of 3: label`
	 */
	itemLabel?: (position: number, total: number, label: string) => string
	/**
	 * What a card with no text reads as: its file count.
	 * @default `1 attachment` / `n attachments`
	 */
	attachmentCountLabel?: (count: number) => string
	/** Distance from the container's bottom edge (usually composer height + 8). */
	bottom: number
	/**
	 * Maximum height (px) of the expanded fan before cards scroll inside a Glaze
	 * `ScrollArea`. Omitted, the stack measures the space above its bottom edge
	 * inside the viewport or nearest clipping ancestor (with a 16px top margin).
	 */
	maxHeight?: number
	/**
	 * The card height. Omitted, it is read from the size step the stack sits in:
	 * 44, or 38 at the compact step.
	 */
	cardHeight?: number
}

const TOP_MARGIN = 16
const SCROLL_PAD = 6

/** Space above `element`'s bottom edge inside the viewport and any clipping ancestor. */
function availableAbove(element: HTMLElement, floor: number): number {
	const rect = element.getBoundingClientRect()
	let ceiling = 0
	let parent = element.parentElement
	while (parent && parent !== document.documentElement) {
		const oy = getComputedStyle(parent).overflowY
		if (oy === 'hidden' || oy === 'clip' || oy === 'auto' || oy === 'scroll') {
			ceiling = Math.max(ceiling, parent.getBoundingClientRect().top)
		}
		parent = parent.parentElement
	}
	return Math.max(floor, Math.floor(rect.bottom - ceiling - TOP_MARGIN))
}

/** `{ class, style }` for a Solid element from StyleX styles. */
const look = (...styles: StyleArg[]) => toSolid(stylex.props(...styles))

export function QueuedStack(props: QueuedStackProps) {
	const [measured, setMeasured] = createSignal(QUEUE_CARD_H)
	const cardH = () => props.cardHeight ?? measured()
	const compact = () => cardH() <= QUEUE_CARD_H_COMPACT
	const [hovered, setHovered] = createSignal(false)
	const [focused, setFocused] = createSignal(false)
	const [pointerDownId, setPointerDownId] = createSignal<string | null>(null)
	const [draggingId, setDraggingId] = createSignal<string | null>(null)
	const [dragY, setDragY] = createSignal(0)
	const [touch, setTouch] = createSignal(false)
	const [tapExpanded, setTapExpanded] = createSignal(false)
	const [ghosts, setGhosts] = createSignal<Ghost[]>([])
	const [available, setAvailable] = createSignal<number>(
		Number.POSITIVE_INFINITY,
	)
	let stackElement: HTMLDivElement | undefined
	let bumpElement: HTMLDivElement | undefined
	let viewportElement: HTMLDivElement | undefined
	let contentElement: HTMLDivElement | undefined
	let dragStartY = 0

	onSettled(() => {
		const stopTouch = watchTouchPrimary(setTouch)
		const onResize = () => refreshAvailable()
		window.addEventListener('resize', onResize, { passive: true })
		return () => {
			stopTouch()
			window.removeEventListener('resize', onResize)
		}
	})

	const count = () => props.queue.length
	const expanded = () =>
		hovered() ||
		focused() ||
		pointerDownId() !== null ||
		draggingId() !== null ||
		tapExpanded()
	const slotY = (index: number) => -index * (cardH() + STACK_GAP)
	const collapsedH = () => collapsedStackHeight(count(), cardH())
	const expandedH = () =>
		count() * cardH() + Math.max(count() - 1, 0) * STACK_GAP
	const maxExpandedH = () => props.maxHeight ?? available()
	const cappedExpandedH = () => Math.min(expandedH(), maxExpandedH())
	const overflowing = () => expanded() && expandedH() > maxExpandedH()
	const contentH = () =>
		overflowing() ? expandedH() + SCROLL_PAD * 2 : cappedExpandedH()
	const hiddenCount = () => Math.max(0, count() - (STACK_MAX_PEEK + 1))

	// Refresh available space in the event that opens the stack (the page or
	// composer may have moved), never in an effect relaying `expanded`.
	const refreshAvailable = () => {
		if (stackElement && props.maxHeight === undefined)
			setAvailable(availableAbove(stackElement, untrack(collapsedH)))
	}

	// When the expanded fan overflows, anchor scroll at the bottom so card 0
	// stays under the cursor and the user scrolls up to reach older cards.
	createEffect(overflowing, (isOverflowing) => {
		if (!viewportElement) return
		if (isOverflowing) {
			const vp = viewportElement
			vp.scrollTop = vp.scrollHeight
			requestAnimationFrame(() => {
				if (viewportElement === vp) vp.scrollTop = vp.scrollHeight
			})
		} else {
			viewportElement.scrollTop = 0
		}
	})

	// A card that left the queue stays for its exit (opacity and scale, 0.12s).
	let previous: QueuedMessage[] = untrack(() => props.queue)
	createEffect(
		() => props.queue,
		(queue) => {
			const gone = previous
				.map((item, index) => ({ item, index }))
				.filter(({ item }) => !queue.some((entry) => entry.id === item.id))
			previous = queue
			// A removed card takes its focus without a focusout.
			if (!stackElement?.contains(document.activeElement)) setFocused(false)
			if (!gone.length) return
			setGhosts((current) => [...current, ...gone])
			setTimeout(
				() =>
					setGhosts((current) =>
						current.filter((ghost) => !gone.includes(ghost)),
					),
				180,
			)
		},
	)
	createEffect(count, (next) => {
		if (next === 0) setTapExpanded(false)
	})

	// Recoil on enqueue: once the collapsed stack hits its peek cap a new
	// message lands out of sight with no visible change, so the whole stack
	// settles on a quick spring. Not while expanded or on the first fill.
	let previousCount = untrack(count)
	createEffect(count, (next) => {
		const before = previousCount
		previousCount = next
		if (next > before && before > 0 && !untrack(expanded) && bumpElement)
			bump(bumpElement)
	})

	createEffect(pointerDownId, (id) => {
		if (!id) return
		let started = false
		return trackPointer(
			(event) => {
				if (!stackElement) return
				if (!started) {
					if (Math.abs(event.clientY - dragStartY) < 4) return
					started = true
					setDraggingId(id)
				}
				const anchor = contentElement ?? stackElement
				if (!anchor) return
				const rect = anchor.getBoundingClientRect()
				const pad = overflowing() ? SCROLL_PAD : 0
				const fromBottom = rect.bottom - pad - event.clientY
				const queue = props.queue
				const slot = Math.max(
					0,
					Math.min(
						queue.length - 1,
						Math.floor(fromBottom / (cardH() + STACK_GAP)),
					),
				)
				const current = queue.findIndex((item) => item.id === id)
				if (current !== -1 && current !== slot) {
					const next = [...queue]
					const [moved] = next.splice(current, 1)
					next.splice(slot, 0, moved!)
					props.onQueueChange(next)
				}
				const minY = -(queue.length - 1) * (cardH() + STACK_GAP)
				setDragY(
					Math.max(
						minY,
						Math.min(0, event.clientY - (rect.bottom - pad) + cardH() / 2),
					),
				)
			},
			() => {
				setPointerDownId(null)
				setDraggingId(null)
			},
		)
	})

	// The stack frame: fades in, its height springs between pile and fan.
	let framePose: ReturnType<typeof createPose> | undefined
	const frameSpring = () => ({
		...resolveSpring(stackElement, 'moderate'),
		bounce: 0,
	})
	const frame = motion((element: HTMLDivElement) => {
		stackElement = element
		if (props.cardHeight === undefined) setMeasured(queueCardHeightAt(element))
		if (props.maxHeight === undefined)
			setAvailable(availableAbove(element, untrack(collapsedH)))
		framePose = createPose(element)
		framePose.set({ opacity: 0, height: untrack(collapsedH) }, { duration: 0 })
		framePose.set({ opacity: 1, height: untrack(collapsedH) }, frameSpring())
		return () => {
			framePose?.stop()
			framePose = undefined
		}
	})
	createEffect(
		() => (expanded() ? cappedExpandedH() : collapsedH()),
		(height) => {
			framePose?.set({ opacity: 1, height }, frameSpring())
		},
	)

	return (
		<Show when={count() > 0 || ghosts().length > 0}>
			<div
				ref={frame}
				{...look(s.stack, s.stackBottom(`${props.bottom}px`))}
				role="group"
				aria-label={props.listLabel ?? 'Queued messages'}
				onMouseEnter={() => {
					refreshAvailable()
					// A tap also sends mouseenter, and nothing sends the leave: on
					// touch it would hold the stack open past the Collapse button.
					setHovered(!touch())
				}}
				onMouseLeave={() => setHovered(false)}
				onFocusIn={() => {
					refreshAvailable()
					setFocused(true)
				}}
				onFocusOut={(event) => {
					const next = event.relatedTarget as Node | null
					if (!next || !event.currentTarget.contains(next)) setFocused(false)
				}}
			>
				<div ref={bumpElement} {...look(s.bump)}>
					<Show
						when={touch() && expanded()}
						fallback={
							<Tooltip>
								<TooltipTrigger
									render={(trigger) => (
										<div
											{...trigger}
											{...look(s.gutter, s.height(`${cardH()}px`))}
										>
											<Show when={hiddenCount() > 0}>
												<span {...look(s.count)}>{count()}</span>
											</Show>
											<IconCornerDownRight
												size={16}
												stroke-width={2}
												{...look(s.glyph)}
											/>
										</div>
									)}
								/>
								<TooltipContent side="left">
									{props.countLabel
										? props.countLabel(count())
										: `${count()} queued message${count() === 1 ? '' : 's'}`}
								</TooltipContent>
							</Tooltip>
						}
					>
						<Tooltip>
							<TooltipTrigger
								render={(trigger) => (
									<button
										{...trigger}
										{...look(s.gutterButton, s.height(`${cardH()}px`))}
										type="button"
										aria-label={
											props.collapseLabel ?? 'Collapse queued messages'
										}
										onPointerDown={(event) => event.stopPropagation()}
										onClick={(event) => {
											event.stopPropagation()
											setTapExpanded(false)
											// The press focused this button, which leaves with the
											// fan: its focus must not hold the stack open.
											setFocused(false)
										}}
									>
										<IconChevronDown
											size={18}
											stroke-width={2}
											{...look(s.glyph)}
										/>
									</button>
								)}
							/>
							<TooltipContent side="left">
								{props.collapseTooltip ?? 'Collapse'}
							</TooltipContent>
						</Tooltip>
					</Show>
					<ScrollArea
						type="hover"
						styles={[s.scrollRoot, !overflowing() && s.scrollUnclipped]}
					>
						<ScrollAreaViewport
							ref={viewportElement}
							fade={overflowing() ? 'vertical' : undefined}
							styles={!overflowing() ? s.scrollUnclipped : undefined}
						>
							<ScrollAreaContent
								ref={contentElement}
								styles={[
									s.scrollContent,
									s.height(overflowing() ? `${contentH()}px` : '100%'),
								]}
							>
								<For each={props.queue} keyed={(item) => item.id}>
									{(item, index) => (
										<Card
											item={item()}
											index={index()}
											total={count()}
											ghost={false}
											expanded={expanded()}
											overflowing={overflowing()}
											touch={touch()}
											compact={compact()}
											cardH={cardH()}
											dragging={draggingId() === item().id}
											dragY={dragY()}
											slotY={slotY}
											steerLabel={props.steerLabel ?? 'Send now'}
											editLabel={props.editLabel ?? 'Edit'}
											removeLabel={props.removeLabel ?? 'Remove'}
											itemLabel={props.itemLabel}
											attachmentCountLabel={props.attachmentCountLabel}
											onEdit={props.onEdit}
											onRemove={props.onRemove}
											onSteer={props.onSteer}
											onTap={() => {
												if (touch() && !expanded()) {
													refreshAvailable()
													setTapExpanded(true)
												}
											}}
											onPointerDown={(event) => {
												if (!expanded() || event.button !== 0) return
												dragStartY = event.clientY
												setDragY(slotY(index()))
												setPointerDownId(item().id)
											}}
										/>
									)}
								</For>
								<For each={ghosts()} keyed={(ghost) => ghost.item.id}>
									{(ghost) => (
										<Card
											item={ghost().item}
											index={ghost().index}
											total={count()}
											ghost
											expanded={expanded()}
											overflowing={overflowing()}
											touch={touch()}
											compact={compact()}
											cardH={cardH()}
											dragging={false}
											dragY={0}
											slotY={slotY}
											steerLabel=""
											editLabel=""
											removeLabel=""
											attachmentCountLabel={props.attachmentCountLabel}
											onEdit={() => {}}
											onRemove={() => {}}
											onTap={() => {}}
											onPointerDown={() => {}}
										/>
									)}
								</For>
							</ScrollAreaContent>
						</ScrollAreaViewport>
						<Show when={overflowing()}>
							<ScrollAreaScrollbar />
						</Show>
					</ScrollArea>
				</div>
			</div>
		</Show>
	)
}

function Card(props: {
	item: QueuedMessage
	index: number
	total: number
	ghost: boolean
	expanded: boolean
	overflowing: boolean
	touch: boolean
	compact: boolean
	cardH: number
	dragging: boolean
	dragY: number
	slotY: (index: number) => number
	steerLabel: string
	editLabel: string
	removeLabel: string
	itemLabel?: (position: number, total: number, label: string) => string
	attachmentCountLabel?: (count: number) => string
	onEdit: (item: QueuedMessage) => void
	onRemove: (item: QueuedMessage) => void
	onSteer?: (item: QueuedMessage) => void
	onTap: () => void
	onPointerDown: (event: PointerEvent) => void
}) {
	const visible = (): Record<string, number> => {
		const peek = Math.min(props.index, STACK_MAX_PEEK)
		return props.expanded
			? {
					y: props.dragging ? props.dragY : props.slotY(props.index),
					scale: props.dragging ? 1.03 : 1,
					opacity: 1,
				}
			: {
					y: -peek * STACK_PEEK,
					scale: 1 - peek * STACK_SCALE,
					opacity: props.index <= STACK_MAX_PEEK ? 1 : 0,
				}
	}
	const target = (): Record<string, number> =>
		props.ghost ? { opacity: 0, scale: 0.9 } : visible()
	const label = () => queuedMessageLabel(props.item, props.attachmentCountLabel)
	const thumb = () => (props.compact ? 24 : 28)
	const radius = () => Math.max(0, 12 - (props.compact ? 7 : 8))
	let pose: ReturnType<typeof createPose> | undefined
	let cardElement: HTMLElement | undefined
	const attach = motion((element: HTMLDivElement) => {
		cardElement = element
		pose = createPose(element)
		// The enter pose, then the target: the card grows in from below.
		pose.set(props.ghost ? visible() : { opacity: 0, y: 14, scale: 0.96 }, {
			duration: 0,
		})
		pose.set(target(), resolveSpring(element, 'moderate'))
		return () => {
			pose?.stop()
			pose = undefined
		}
	})
	createEffect(
		() => ({ ...target(), dragging: props.dragging, ghost: props.ghost }),
		({ dragging, ghost, ...next }) => {
			pose?.set(
				next,
				ghost
					? { duration: 0.12 }
					: dragging
						? { duration: 0 }
						: resolveSpring(cardElement, 'moderate'),
			)
		},
	)
	const withFiles = () => props.item.files.length > 0
	// Edit, Send now and Remove share one tooltip that glides between them (FF's
	// TooltipGroup); each trigger hands it its label as the payload.
	const tooltip = createTooltipController<string>()
	const action = (
		name: () => string,
		text: () => string,
		run: () => void,
		glyph: () => unknown,
	) => (
		<TooltipTrigger
			controller={tooltip}
			payload={name()}
			render={(trigger) => (
				<button
					{...trigger}
					{...look(s.action)}
					type="button"
					aria-label={`${name()}: ${text()}`}
					onPointerDown={(event) => event.stopPropagation()}
					onDblClick={(event) => event.stopPropagation()}
					onClick={(event) => {
						event.stopPropagation()
						run()
					}}
				>
					{glyph() as never}
				</button>
			)}
		/>
	)
	return (
		<div
			ref={attach}
			role="group"
			aria-label={
				props.itemLabel
					? props.itemLabel(props.index + 1, props.total, label())
					: `Queued message ${props.index + 1} of ${props.total}: ${label()}`
			}
			aria-hidden={props.ghost ? 'true' : undefined}
			tabindex={props.ghost ? undefined : 0}
			onDblClick={() => props.onEdit(props.item)}
			onClick={() => props.onTap()}
			onPointerDown={(event) => props.onPointerDown(event)}
			onFocus={() => {
				if (props.overflowing) cardElement?.scrollIntoView({ block: 'nearest' })
			}}
			onKeyDown={(event) => {
				if (event.target !== event.currentTarget) return
				if (event.key === 'Enter' || event.key === 'F2') {
					event.preventDefault()
					props.onEdit(props.item)
				} else if (event.key === 'Delete' || event.key === 'Backspace') {
					event.preventDefault()
					props.onRemove(props.item)
				}
			}}
			{...look(
				queuedCardMarker,
				s.card,
				props.expanded && s.cardActive,
				props.compact
					? withFiles()
						? s.cardCompactFiles
						: s.cardCompactPlain
					: withFiles()
						? s.cardFiles
						: s.cardPlain,
				s.cardBottom(props.overflowing ? `${SCROLL_PAD}px` : '0px'),
				s.cardRuntime(
					`${props.cardH}px`,
					props.dragging ? 200 : 100 - props.index,
					props.expanded ? 'none' : null,
					props.ghost ? 'none' : 'auto',
				),
			)}
		>
			<Show when={withFiles()}>
				<div {...look(s.files)}>
					<For each={props.item.files.slice(0, 3)}>
						{(file) => (
							<FileThumbnail file={file} size={thumb()} radius={radius()} />
						)}
					</For>
					<Show when={props.item.files.length > 3}>
						<span
							{...look(s.more, s.moreSize(`${thumb()}px`, `${radius()}px`))}
						>
							+{props.item.files.length - 3}
						</span>
					</Show>
				</div>
			</Show>
			<span {...look(s.text)}>{label()}</span>
			<Tooltip controller={tooltip}>
				<TooltipContent<string>>{(state) => state.payload}</TooltipContent>
			</Tooltip>
			<div {...look(s.actions)}>
				{action(
					() => props.editLabel,
					label,
					() => props.onEdit(props.item),
					() => (
						<IconPencil size={14} stroke-width={2} {...look(s.glyph)} />
					),
				)}
				<Show when={props.onSteer}>
					{(steer) =>
						action(
							() => props.steerLabel,
							label,
							() => steer()(props.item),
							() => (
								<IconArrowUp size={14} stroke-width={2.5} {...look(s.glyph)} />
							),
						)
					}
				</Show>
				{action(
					() => props.removeLabel,
					label,
					() => props.onRemove(props.item),
					() => (
						<IconX size={14} stroke-width={2} {...look(s.glyph)} />
					),
				)}
			</div>
		</div>
	)
}
