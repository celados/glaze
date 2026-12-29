import type { JSX } from '@solidjs/web'

import { children as resolveChildren, For, omit, Show } from 'solid-js'

import type { ChatMessageStyleOptions } from '../stylex/chat-message'
import type { StyleArg } from '../stylex/compose'
import type { RemoteFile } from './file-thumbnail'

import { attachChatMessage } from '../motion/fluid/chat-message'
import { chatMessageStyle } from '../stylex/chat-message'
import { mergeStyle } from '../stylex/compose'
import { FileThumbnail } from './file-thumbnail'
import { motion } from './motion'

export type ChatMessageProps = Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	'class'
> & {
	/**
	 * Who sent the message. `user` is a right-aligned accent bubble, `assistant`
	 * left-aligned plain text; it also sets the entrance transform origin.
	 */
	from: 'user' | 'assistant'
	/**
	 * Attachments, rendered as square thumbnails above the bubble: `File`s from
	 * the composer, or `{ url, mediaType, filename? }` for files that live at a
	 * URL (a saved conversation, an image the assistant made). The second shape
	 * is the AI SDK's file part, so those pass straight in.
	 */
	files?: (File | RemoteFile)[]
	/**
	 * Side length of each attachment thumbnail in pixels.
	 *
	 * @default 64
	 */
	thumbnailSize?: number
	/**
	 * Timestamp in the hover-revealed meta row, before the actions. User messages
	 * only; the caller pre-formats it (`"Wednesday 6:08 PM"`).
	 */
	time?: JSX.Element
	/**
	 * Icon-only action buttons (copy, edit, regenerate) in the meta row. The row
	 * always reserves its height, so revealing it never shifts the layout. Give
	 * each `<button>` the meta row's action look, FF's 24px square with a 13px
	 * glyph: `chatMessageStyle({ from }).action()` from
	 * `@celados/glaze/stylex/chat-message`, plus an `aria-label`.
	 */
	actions?: JSX.Element
	/**
	 * Whether the message plays its entrance (rise, scale and fade). Pass `false`
	 * for messages already in the transcript when it first renders, so only the
	 * ones added later animate in (FF `AnimatePresence initial={false}`). Layout
	 * motion (earlier messages gliding to a new place) starts once the entrance
	 * has finished, either way. Read at mount.
	 *
	 * @default true
	 */
	entrance?: boolean
	/** Message body. Omitted, the text bubble is dropped (attachment-only). */
	children?: JSX.Element
	/** Pins the density step; omitted, the message follows the size theme. */
	size?: ChatMessageStyleOptions['size']
	class?: string
	/** StyleX overrides on the root, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * Fluid Functionalism ChatMessage: one transcript entry with entrance and
 * layout motion. A right-aligned accent bubble for the user, left-aligned plain
 * text for the assistant, optional file attachments and a meta row (timestamp
 * and actions) that appears on hover or focus, and always on touch.
 */
export function ChatMessage(props: ChatMessageProps) {
	const rest = omit(
		props,
		'from',
		'files',
		'entrance',
		'thumbnailSize',
		'time',
		'actions',
		'children',
		'size',
		'styles',
		'class',
	)
	const body = resolveChildren(() => props.children)
	const hasBody = () => {
		const value = body()
		return (
			value != null && value !== '' && !(Array.isArray(value) && !value.length)
		)
	}
	const actions = resolveChildren(() => props.actions)
	const time = resolveChildren(() => props.time)
	const user = () => props.from === 'user'
	const showTime = () => user() && time() != null && time() !== false
	const hasActions = () => actions() != null && actions() !== false
	const parts = () => chatMessageStyle({ from: props.from, size: props.size })
	const root = () => parts().root(props.styles)
	const entrance = motion((element: HTMLElement) =>
		attachChatMessage(element, { entrance: props.entrance }),
	)
	return (
		<div
			{...rest}
			{...root()}
			class={[root().class, props.class]}
			style={mergeStyle(root().style, props.style)}
			ref={entrance as (element: HTMLDivElement | null) => void}
		>
			<Show when={props.files?.length}>
				<div {...parts().files()}>
					<For each={props.files!}>
						{(file) => (
							<FileThumbnail file={file} size={props.thumbnailSize ?? 64} />
						)}
					</For>
				</div>
			</Show>
			<Show when={hasBody()}>
				<div {...parts().body()}>{body()}</div>
			</Show>
			<Show when={showTime() || hasActions()}>
				<div {...parts().meta()}>
					<Show when={showTime()}>
						<span {...parts().time()}>{time()}</span>
					</Show>
					<Show when={hasActions()}>
						<span {...parts().actions()}>{actions()}</span>
					</Show>
				</div>
			</Show>
		</div>
	)
}
