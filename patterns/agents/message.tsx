import type { JSX } from '@solidjs/web'
import type { StyleXStyles } from '@stylexjs/stylex'

import { IconBot, IconUser } from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import { avatarStyle } from '@celados/glaze/stylex/avatar'
import { type StyleArg, withStyleX } from '@celados/glaze/stylex/compose'
import * as stylex from '@stylexjs/stylex'
import { Avatar, AvatarFallback, AvatarImage } from '@ui-sdk/solid/avatar'
import {
	createContext,
	createMemo,
	omit,
	Show,
	useContext,
	type ComponentProps,
} from 'solid-js'

import { agentStyles as s } from './agents-styles'
import { MessageSideContext } from './message-context'
import { attachMessageRow } from './message.motion'

export {
	MessageBubble,
	MessageBubbleCollapsible,
	MessageBubbleContent,
	MessageBubbleGroup,
} from './message-bubble'
export { MessageScroller } from './message-scroller'
export type { MessageScrollerProps } from './message-scroller'

export type MessageFrom = 'user' | 'assistant'
export type { MessageBubbleAlign, MessageBubbleVariant } from './message-bubble'

type MessageContextValue = { from: () => MessageFrom }

const MessageContext = createContext<MessageContextValue>({
	from: () => 'assistant',
})

export type MessageProps = JSX.HTMLAttributes<HTMLElement> & {
	from: MessageFrom
	animateIn?: boolean
	children?: JSX.Element
}

export type MessageGroupProps = JSX.HTMLAttributes<HTMLDivElement> & {
	spacing?: 'compact' | 'default'
}

/**
 * UI SDK's `Avatar` props on the sender's tile. `src` shows a picture once it
 * loads; `children` is the fallback (an icon or initials) while it does not.
 * `placeholder` keeps the column's width for a follow-up message from the same
 * sender and hides the tile.
 */
export type MessageAvatarProps = Omit<
	ComponentProps<typeof Avatar>,
	'children'
> & {
	placeholder?: boolean
	src?: string
	alt?: string
	styles?: StyleXStyles
	children?: JSX.Element
}

export type MessageContentProps = JSX.HTMLAttributes<HTMLDivElement> & {
	/** Styles of the content column, after its own. */
	styles?: StyleArg
}
export type MessageHeaderProps = JSX.HTMLAttributes<HTMLDivElement>
export type MessageFooterProps = JSX.HTMLAttributes<HTMLDivElement>
export type MessageMarkerProps = JSX.HTMLAttributes<HTMLDivElement>
export type MessageTypingProps = JSX.HTMLAttributes<HTMLSpanElement> & {
	label?: string
}

export function Message(props: MessageProps) {
	const from = createMemo(() => props.from)
	const side = createMemo(() => (from() === 'user' ? 'end' : 'start'))
	const isUser = createMemo(() => from() === 'user')
	// Derive compiled props in component-owned memos before motion samples them.
	const animateIn = createMemo(() => props.animateIn ?? false)
	const attach = motion<HTMLElement>((element) =>
		attachMessageRow(element, {
			animateIn,
			side,
		}),
	)
	const rest = omit(props, 'from', 'animateIn', 'children', 'class')
	const attrs = () => stylex.props(s.messageRow, isUser() && s.messageRowUser)
	return (
		<MessageSideContext value={{ side }}>
			<MessageContext value={{ from }}>
				<article
					// MessageScroller finds turns, and their text, by these slots.
					data-slot="message"
					data-from={from()}
					aria-label={props['aria-label'] ?? `${from()} message`}
					{...rest}
					ref={attach}
					{...attrs()}
					class={[attrs().class, props.class]}
				>
					{props.children}
				</article>
			</MessageContext>
		</MessageSideContext>
	)
}

export function MessageGroup(props: MessageGroupProps) {
	const rest = omit(props, 'spacing', 'children', 'class')
	const compact = createMemo(() => (props.spacing ?? 'compact') === 'compact')
	const attrs = () =>
		stylex.props(
			s.messageGroup,
			compact() ? s.messageGroupCompact : s.messageGroupDefault,
		)
	return (
		<div {...rest} {...attrs()} class={[attrs().class, props.class]}>
			{props.children}
		</div>
	)
}

export function MessageAvatar(props: MessageAvatarProps) {
	const rest = omit(
		props,
		'placeholder',
		'children',
		'class',
		'style',
		'src',
		'alt',
		'styles',
	)
	const a = avatarStyle()
	return (
		<Avatar
			{...rest}
			aria-hidden={props.placeholder ? 'true' : undefined}
			{...withStyleX(
				() =>
					a.root(props.placeholder && s.messageAvatarPlaceholder, props.styles),
				props,
			)}
		>
			<Show when={props.src}>
				{(src) => (
					<AvatarImage src={src()} alt={props.alt ?? ''} {...a.image()} />
				)}
			</Show>
			<AvatarFallback {...a.fallback()}>{props.children}</AvatarFallback>
		</Avatar>
	)
}

export function MessageContent(props: MessageContentProps) {
	const message = useContext(MessageContext)
	const isUser = createMemo(() => message.from() === 'user')
	const rest = omit(props, 'class', 'styles')
	const attrs = () =>
		stylex.props(
			s.messageContent,
			isUser() && s.messageContentUser,
			props.styles,
		)
	return (
		<div
			data-slot="message-content"
			{...rest}
			{...attrs()}
			class={[attrs().class, props.class]}
		>
			{props.children}
		</div>
	)
}

export function MessageHeader(props: MessageHeaderProps) {
	const message = useContext(MessageContext)
	const isUser = createMemo(() => message.from() === 'user')
	const rest = omit(props, 'class')
	const attrs = () =>
		stylex.props(
			s.messageHeaderFooter,
			s.messageHeader,
			isUser() && s.messageHeaderUser,
		)
	return (
		<div {...rest} {...attrs()} class={[attrs().class, props.class]}>
			{props.children}
		</div>
	)
}

export function MessageFooter(props: MessageFooterProps) {
	const message = useContext(MessageContext)
	const isUser = createMemo(() => message.from() === 'user')
	const rest = omit(props, 'class')
	const attrs = () =>
		stylex.props(
			s.messageHeaderFooter,
			s.messageFooter,
			isUser() && s.messageFooterUser,
		)
	return (
		<div {...rest} {...attrs()} class={[attrs().class, props.class]}>
			{props.children}
		</div>
	)
}

export function MessageMarker(props: MessageMarkerProps) {
	const rest = omit(props, 'class')
	const attrs = () => stylex.props(s.messageMarker)
	return (
		<div {...rest} {...attrs()} class={[attrs().class, props.class]}>
			{props.children}
		</div>
	)
}

export function MessageTyping(props: MessageTypingProps) {
	const rest = omit(props, 'label', 'children', 'class')
	const attrs = () => stylex.props(s.messageTyping)
	return (
		<span {...rest} {...attrs()} class={[attrs().class, props.class]}>
			<span {...stylex.props(s.srOnly)}>{props.label ?? 'Responding'}</span>
			<span aria-hidden="true" {...stylex.props(s.messageTypingDot)} />
			<span
				aria-hidden="true"
				{...stylex.props(s.messageTypingDot, s.messageTypingDotDelay1)}
			/>
			<span
				aria-hidden="true"
				{...stylex.props(s.messageTypingDot, s.messageTypingDotDelay2)}
			/>
		</span>
	)
}

export function DefaultMessageAvatar(props: { from: MessageFrom }) {
	return (
		<MessageAvatar>
			<Show
				when={props.from === 'user'}
				fallback={
					<IconBot aria-hidden="true" {...stylex.props(s.messageAvatarGlyph)} />
				}
			>
				<IconUser aria-hidden="true" {...stylex.props(s.messageAvatarGlyph)} />
			</Show>
		</MessageAvatar>
	)
}
