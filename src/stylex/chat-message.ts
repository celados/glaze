import type { StyleXStyles } from '@stylexjs/stylex'

import * as stylex from '@stylexjs/stylex'

import type { SizeName } from '../styles/theme-names'
import type { StyleArg, StyleProps } from './compose'

import {
	chatMessageStyles as s,
	messageMarker,
} from '../styles/chat-message.stylex'
import { sizeThemes } from '../styles/theme-names'
import { toSolid } from './compose'

// `@celados/glaze/stylex/chat-message`: the Fluid Functionalism ChatMessage
// look, one function per part. The raw styles are
// src/styles/chat-message.stylex.ts.
//
// The structure the selectors assume (the contract):
//
//   <div {...root()}>                    one transcript entry; the motion
//                                        (`attachChatMessage`) goes here
//     <div {...files()}>…</div>          attachment thumbnails (optional)
//     <div {...body()}>text</div>        the bubble for `from: 'user'`
//     <div {...meta()}>                  always rendered: reserves its height
//       <span {...time()}>6:08 PM</span>
//       <span {...actions()}>
//         <button {...action()} aria-label="Copy">…</button>
//       </span>
//     </div>
//   </div>
//
// - `root` carries the message marker: `meta` appears on the root's `:hover`
//   or `:focus-within` (`when.ancestor`) where a pointer can hover, and is
//   always shown on touch.

export type ChatMessageStyleOptions = {
	/** `user`: a right-aligned accent bubble; `assistant`: plain text. */
	from: 'user' | 'assistant'
	/** Pins the density step; omitted, the region's size theme applies. */
	size?: SizeName
}

type ChatMessagePart =
	| 'root'
	| 'files'
	| 'body'
	| 'meta'
	| 'time'
	| 'actions'
	| 'action'

/** The ordered StyleX styles of each part (`chatMessageStyleList(o).body`). */
export function chatMessageStyleList(
	options: ChatMessageStyleOptions,
): Record<ChatMessagePart, StyleXStyles[]> {
	const user = options.from === 'user'
	return {
		root: [
			options.size ? sizeThemes[options.size] : null,
			messageMarker,
			s.root,
			user ? s.user : s.assistant,
		] as StyleXStyles[],
		files: [s.files, user ? s.filesUser : s.filesAssistant] as StyleXStyles[],
		body: [s.body, user ? s.bubble : null] as StyleXStyles[],
		meta: [s.meta, s.metaReveal] as StyleXStyles[],
		time: [s.time] as StyleXStyles[],
		actions: [s.actions] as StyleXStyles[],
		action: [s.action] as StyleXStyles[],
	}
}

/** One part: `(...styles) => { class, style }`, the app's styles last. */
export type ChatMessagePartStyle = (...styles: StyleArg[]) => StyleProps

/**
 * The ChatMessage look as part functions, one per element of the structure
 * above: `const m = chatMessageStyle({ from: 'user' }); <div {...m.root()}><div
 * {...m.body()}>Hi</div></div>`. The entrance and layout motion are
 * `attachChatMessage` (`@celados/glaze/motion/chat-message`) on the root.
 */
export function chatMessageStyle(
	options: ChatMessageStyleOptions,
): Record<ChatMessagePart, ChatMessagePartStyle> {
	const list = chatMessageStyleList(options)
	const bind =
		(part: ChatMessagePart): ChatMessagePartStyle =>
		(...styles) =>
			toSolid(stylex.props(...list[part], ...styles))
	return {
		root: bind('root'),
		files: bind('files'),
		body: bind('body'),
		meta: bind('meta'),
		time: bind('time'),
		actions: bind('actions'),
		action: bind('action'),
	}
}
