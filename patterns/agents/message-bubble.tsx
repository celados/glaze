import type { JSX } from '@solidjs/web'

import { IconChevronDown } from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import * as stylex from '@stylexjs/stylex'
import { Button } from '@ui-sdk/solid/button'
import {
	createContext,
	createMemo,
	createSignal,
	createUniqueId,
	omit,
	Show,
	useContext,
	untrack,
} from 'solid-js'

import { prose } from './agent-prose'
import { agentProseStyles as proseStyles } from './agent-prose-styles'
import { agentStyles as s } from './agents-styles'
import { MessageSideContext, type MessageSide } from './message-context'
import { attachMessageBubbleSurface } from './message.motion'

export type MessageBubbleVariant =
	| 'solid'
	| 'soft'
	| 'tint'
	| 'outline'
	| 'ghost'
	| 'danger'
export type MessageBubbleAlign = MessageSide

type MessageBubbleContextValue = {
	align: () => MessageBubbleAlign
	animateIn: () => boolean
	variant: () => MessageBubbleVariant
}

const MessageBubbleContext = createContext<MessageBubbleContextValue>({
	align: () => 'start',
	animateIn: () => true,
	variant: () => 'soft',
})

export type MessageBubbleProps = JSX.HTMLAttributes<HTMLDivElement> & {
	variant?: MessageBubbleVariant
	align?: MessageBubbleAlign
	animateIn?: boolean
	children?: JSX.Element
}

export type MessageBubbleContentProps = JSX.HTMLAttributes<HTMLDivElement>

export type MessageBubbleGroupProps = JSX.HTMLAttributes<HTMLDivElement> & {
	spacing?: 'compact' | 'default'
}

export type MessageBubbleCollapsibleProps =
	JSX.HTMLAttributes<HTMLDivElement> & {
		open?: boolean
		defaultOpen?: boolean
		onOpenChange?: (open: boolean) => void
		collapsedLines?: 2 | 3 | 4 | 5 | 6
		moreLabel?: JSX.Element
		lessLabel?: JSX.Element
		contentClassName?: string
		triggerClassName?: string
		children?: JSX.Element
	}

export function MessageBubble(props: MessageBubbleProps) {
	const side = useContext(MessageSideContext)
	const align = createMemo(() => props.align ?? side.side())
	const isEnd = createMemo(() => align() === 'end')
	const context = {
		align,
		animateIn: createMemo(() => props.animateIn ?? false),
		variant: () => props.variant ?? 'soft',
	}
	const rest = omit(props, 'variant', 'align', 'animateIn', 'children', 'class')
	const attrs = () =>
		stylex.props(s.bubbleColumn, isEnd() && s.bubbleColumnUser)
	return (
		<MessageBubbleContext value={context}>
			<div
				data-align={align()}
				data-variant={context.variant()}
				{...rest}
				{...attrs()}
				class={[attrs().class, props.class]}
			>
				{props.children}
			</div>
		</MessageBubbleContext>
	)
}

/**
 * The bubble itself: a surface that pops in on mount and springs to the
 * content's size as it streams, behind prose styled for a bubble. A link or a
 * button around a bubble is the app's element outside it.
 */
export function MessageBubbleContent(props: MessageBubbleContentProps) {
	const bubble = useContext(MessageBubbleContext)
	const variant = () => bubble.variant()
	const ghost = createMemo(() => variant() === 'ghost')
	const attachProse = prose('bubble')
	const isEnd = createMemo(() => bubble.align() === 'end')
	const contentVariantStyle = () => {
		if (variant() === 'solid') return s.bubbleContentSolid
		if (variant() === 'ghost') return s.bubbleContentGhost
		if (variant() === 'danger') return s.bubbleContentDanger
		return false
	}
	const surfaceVariantStyle = () => {
		if (variant() === 'solid') return s.bubbleSurfaceSolid
		if (variant() === 'soft') return s.bubbleSurfaceSoft
		if (variant() === 'tint') return s.bubbleSurfaceTint
		if (variant() === 'outline') return s.bubbleSurfaceOutline
		if (variant() === 'danger') return s.bubbleSurfaceDanger
		return false
	}
	const surface = motion<HTMLSpanElement>((element) =>
		attachMessageBubbleSurface(element, {
			animateIn: bubble.animateIn,
			side: bubble.align,
		}),
	)
	const rest = omit(props, 'children', 'class', 'ref')
	const attrs = () =>
		stylex.props(
			s.bubbleContent,
			isEnd() && s.bubbleContentUser,
			contentVariantStyle(),
			ghost() && proseStyles.ghost,
		)
	return (
		<div
			data-slot="message-bubble-content"
			data-agent-prose="bubble"
			ref={[attachProse, untrack(() => props.ref)]}
			{...rest}
			{...attrs()}
			class={[attrs().class, props.class]}
		>
			<Show when={!ghost()}>
				<span
					aria-hidden="true"
					ref={surface}
					{...stylex.props(
						s.bubbleSurface,
						isEnd() ? s.bubbleSurfaceEnd : s.bubbleSurfaceStart,
						surfaceVariantStyle(),
					)}
				/>
			</Show>
			<div {...stylex.props(s.bubbleInner)}>{props.children}</div>
		</div>
	)
}

export function MessageBubbleGroup(props: MessageBubbleGroupProps) {
	const rest = omit(props, 'spacing', 'children', 'class')
	const compact = createMemo(() => (props.spacing ?? 'compact') === 'compact')
	const attrs = () =>
		stylex.props(
			s.bubbleGroup,
			compact() ? s.bubbleGroupCompact : s.bubbleGroupDefault,
		)
	return (
		<div {...rest} {...attrs()} class={[attrs().class, props.class]}>
			{props.children}
		</div>
	)
}

/**
 * Show more for a long message: the text stays in the reading flow, clamped to
 * `collapsedLines` and faded at the cut, and the toggle (UI SDK's Button,
 * `aria-expanded` on the text it controls) releases the clamp. It is a clamp,
 * not a Collapsible: the first lines are the summary and never hide.
 */
export function MessageBubbleCollapsible(props: MessageBubbleCollapsibleProps) {
	const contentId = `${createUniqueId()}-content`
	const [internalOpen, setInternalOpen] = createSignal(
		props.defaultOpen ?? false,
	)
	const currentOpen = () => props.open ?? internalOpen()
	const closed = createMemo(() => !currentOpen())
	const collapsedStyle = () => {
		const lines = props.collapsedLines ?? 4
		if (lines === 2) return s.collapsibleClosed2
		if (lines === 3) return s.collapsibleClosed3
		if (lines === 5) return s.collapsibleClosed5
		if (lines === 6) return s.collapsibleClosed6
		return s.collapsibleClosed4
	}
	const setOpen = (next: boolean) => {
		if (props.open === undefined) setInternalOpen(next)
		props.onOpenChange?.(next)
	}
	const rest = omit(
		props,
		'open',
		'defaultOpen',
		'onOpenChange',
		'collapsedLines',
		'moreLabel',
		'lessLabel',
		'contentClassName',
		'triggerClassName',
		'children',
		'class',
	)
	const attrs = () => stylex.props(s.collapsible)
	const content = () =>
		stylex.props(
			s.collapsibleContent,
			closed() ? collapsedStyle() : false,
			closed() && s.collapsibleMask,
		)
	const trigger = () => stylex.props(s.collapsibleTrigger)
	return (
		<div
			data-open={currentOpen() ? '' : undefined}
			{...rest}
			{...attrs()}
			class={[attrs().class, props.class]}
		>
			<div
				id={contentId}
				{...content()}
				class={[content().class, props.contentClassName]}
			>
				{props.children}
			</div>
			<Button
				aria-expanded={currentOpen() ? 'true' : 'false'}
				aria-controls={contentId}
				onClick={() => setOpen(!currentOpen())}
				{...trigger()}
				class={[trigger().class, props.triggerClassName]}
			>
				<span>
					{currentOpen()
						? (props.lessLabel ?? 'Show less')
						: (props.moreLabel ?? 'Show more')}
				</span>
				<span
					aria-hidden="true"
					{...stylex.props(
						s.collapsibleIcon,
						currentOpen() && s.collapsibleIconOpen,
					)}
				>
					<IconChevronDown
						aria-hidden="true"
						{...stylex.props(s.collapsibleGlyph)}
					/>
				</span>
			</Button>
		</div>
	)
}
