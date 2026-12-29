import type { JSX } from '@solidjs/web'
import type { ChangeDetails, ChangeSource } from '@ui-sdk/core'
import type { FileInputValueChangeDetails } from '@ui-sdk/solid/file-input'
import type { InputController } from '@ui-sdk/solid/textarea'
import type {
	Token,
	TokenCodec,
	TokenInputEditorState,
	TokenInputValue,
	TokenInputValueChangeDetails,
} from '@ui-sdk/solid/token-input'
import type { TriggerDefinition } from '@ui-sdk/solid/trigger-menu'

import { dynamic } from '@solidjs/web'
import {
	createInputHistory,
	createListbox,
	definePrimitive,
} from '@ui-sdk/core'
import { Collapsible, CollapsiblePanel } from '@ui-sdk/solid/collapsible'
import {
	createFileInputController,
	FileInput,
	FileInputDropzone,
	FileInputItem,
	FileInputItemRemove,
} from '@ui-sdk/solid/file-input'
import { createInputController, Textarea } from '@ui-sdk/solid/textarea'
import {
	createTokenInputController,
	toLabel,
	TokenInput,
	TokenInputEditor,
	TokenInputToken,
} from '@ui-sdk/solid/token-input'
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	For,
	onCleanup,
	omit,
	Show,
	untrack,
	type ComponentProps,
} from 'solid-js'

import type { IconComponent, IconComponentProps } from '../primitives/icon'
import type { StyleArg } from '../stylex/compose'
import type { InputMessageStyleOptions } from '../stylex/input-message'

import { attachFluidHover } from '../motion/fluid/fluid-hover'
import { attachComposerItems } from '../motion/fluid/input-message'
import { chain, withStyleX } from '../stylex/compose'
import { fluidHoverIndex } from '../stylex/fluid-hover'
import {
	inputMessageStyle,
	inputMessageSuggestionsPanel,
	inputMessageTileThumb,
} from '../stylex/input-message'
import { FileThumbnail } from './file-thumbnail'
import {
	IconArrowDown,
	IconArrowUp,
	IconCornerDownLeft,
	IconImage,
	IconX,
} from './icons'
import { motion } from './motion'
import {
	TriggerMenu,
	TriggerMenuContent,
	TriggerMenuEmpty,
	TriggerMenuGroup,
	TriggerMenuGroupLabel,
	TriggerMenuItem,
	TriggerMenuList,
	TriggerMenuSeparator,
	TriggerMenuStatus,
	type TriggerMenuData,
	type TriggerMenuDataItem,
} from './trigger-menu'

// Fluid Functionalism InputMessage (FF registry/default/input-message.tsx) on
// UI SDK: the field is UI SDK's Textarea (autoResize, Enter submits, Shift+Enter
// breaks the line, `createInputHistory` recalls sent messages), attachments are
// UI SDK's FileInput with the card as its drop zone (picker, drop and paste,
// `accept`, `maxFiles`), and the files, queue and suggestions regions are
// Collapsible panels, so UI SDK owns their presence and CSS animates them.
// Glaze holds what no primitive does: the queue and its auto-dispatch, the send
// button's mode, the suggestion list's virtual focus and the edge ring.

const DEFAULT_ACCEPT = 'image/png,image/jpeg,application/pdf'

// Queue item keys. A counter with a time prefix is unique within a page and,
// unlike crypto.randomUUID(), also works on plain-HTTP origins.
let queuedMessageCount = 0
const nextQueuedId = () =>
	`q-${Date.now().toString(36)}-${(queuedMessageCount++).toString(36)}`

/** A message held while the assistant responds (FF `QueuedMessage`). */
export type QueuedMessage = {
	/** A stable key minted on enqueue. */
	id: string
	/** The trimmed text. */
	text: string
	/** The files attached when it was queued, so editing restores both. */
	files: File[]
	/**
	 * With `triggers`: the structured value (text and tokens) it was queued with,
	 * so dispatching or steering it still carries its tokens and editing it
	 * restores them. `text` stays its readable projection (`Ping @whiteboard`).
	 */
	tokens?: TokenInputValue
}

/**
 * What `onSend` receives first: the trimmed text and the attached files. With
 * `triggers`, `text` is the readable projection (each token as its trigger
 * and label: `Ping @whiteboard now`; ids live in `tokens`) and `tokens` is the
 * structured value, trimmed: strings and tokens in order, each
 * token `{ type, value, label, id, data }`. Without `triggers`, `tokens` is
 * absent.
 */
export type InputMessageSend = {
	text: string
	files: File[]
	tokens?: TokenInputValue
}

/**
 * Why a message is sent: Enter in the field (`submit-key`), the send button
 * (`send-press`), a queued message dispatching when the response ends
 * (`queue-dispatch`), or a message sent into the running reply (`steer`:
 * Cmd/Ctrl+Enter on the draft, or a queued row's Send now).
 */
export type InputMessageSendReason =
	| 'submit-key'
	| 'send-press'
	| 'queue-dispatch'
	| 'steer'

/**
 * `onSend`'s details. `cancel()` keeps the draft (or the queued message) where
 * it is; otherwise the composer empties after the callback.
 */
export type InputMessageSendDetails = ChangeDetails<InputMessageSendReason> & {
	/** For `queue-dispatch` and a queued message's `steer`: its id. */
	queuedId?: string
}

/**
 * Why the queue changes: a submit while streaming (`enqueue`), a row pulled
 * back into the field (`edit`), a row's remove button or Delete
 * (`remove-press`), Alt+Arrow (`move-key`), a drag (`drag`), its head sent
 * when the response ends (`dispatch`), or a row sent into the running reply
 * (`steer`).
 */
export type InputMessageQueueChangeReason =
	| 'enqueue'
	| 'edit'
	| 'remove-press'
	| 'move-key'
	| 'drag'
	| 'dispatch'
	| 'steer'

export type InputMessageQueueChangeDetails =
	ChangeDetails<InputMessageQueueChangeReason>

export type InputMessageStopDetails = ChangeDetails<'stop-press'>

export type InputMessageSendMode = 'send' | 'queue' | 'stop'

/**
 * What the composer lets the app do from outside, handed to `apiRef`: send a
 * queued message into the running reply from the app's own queue view
 * (`QueuedStack`'s Send now).
 */
export type InputMessageApi = {
	/**
	 * Sends the queued message `id` now, as the row's Send now does: `onSend`
	 * with reason `steer` and its `queuedId`, then the item leaves the queue
	 * (`onQueueChange` reason `steer`). Returns whether it was sent: `false`
	 * when `steer` is off, nothing is streaming, `id` is not queued, or
	 * `details.cancel()` ran.
	 */
	steer: (id: string, event?: Event) => boolean
}

export type InputMessageSlotContext = {
	/** Opens the system file picker (attachments on). */
	openFilePicker: () => void
	/** The attached files. */
	readonly files: readonly File[]
}

export type InputMessageSlot =
	| JSX.Element
	| ((context: InputMessageSlotContext) => JSX.Element)

/** A glyph is decoration: hidden from assistive technology. */
const decorative = { 'aria-hidden': 'true' } as IconComponentProps

type InputMessageOwn = {
	/**
	 * Mentions and commands: UI SDK's trigger definitions verbatim (`char`, `type`,
	 * `items` as an array, groups or a loader, `boundary`, `filter`, `insert`, ...;
	 * docs: `@ui-sdk/solid` `components/trigger-menu.md`, "Triggers as Data").
	 * With it, the field is UI SDK's token editor (a multi-line `textbox` that
	 * holds text and tokens, in the same place and size as the textarea) with a
	 * Glaze `TriggerMenu` at the caret: typing a trigger such as `@` opens the
	 * candidates, Enter or Tab inserts the chosen one as an inline token (its
	 * label prefixed by the trigger, then a space), Backspace beside a token
	 * removes it whole. While the menu is open it owns Enter, Tab, the arrows and
	 * Escape: nothing sends, no history is recalled and no suggestion is chosen.
	 * `onSend` then also receives the structured `tokens`. Read once, at mount:
	 * a composer is a token composer or a plain one for its life. In token mode
	 * `value`, `defaultValue`, `onValueChange` and `controller` do not apply (the
	 * value is `tokenValue`), and `ref` is the editor element.
	 */
	triggers?: TriggerDefinition[]
	/**
	 * A glyph for a token by its type (a person, a node), for the chip in the text
	 * and for the candidate's row in the menu. A row's token is `{ type, value,
	 * label, data: { trigger, group } }`: `type` the trigger's (`mention` by
	 * default), `group` the label of the group the row is in, so one trigger with
	 * a group per kind can still pick a glyph per kind. A chip's token is the one
	 * inserted (the trigger's `insert` may set its `type` and `data`). None by
	 * default.
	 */
	tokenIcon?: (token: Token) => IconComponent | undefined
	/**
	 * How tokens become text and back on the clipboard and in a form (UI SDK's
	 * `TokenCodec`; default `[@label](type:value)`). `text` in `onSend` does not
	 * use it: an app wanting the codec form calls `toText(message.tokens, codec)`.
	 */
	codec?: TokenCodec
	/**
	 * The structured value of a token composer (UI SDK TokenInput's `value`),
	 * controlled: an array of text and tokens. Update it in `onTokenValueChange`.
	 */
	tokenValue?: TokenInputValue
	/** The structured value at first, uncontrolled (TokenInput's `defaultValue`). */
	defaultTokenValue?: TokenInputValue
	/**
	 * Runs before the structured value changes (TokenInput's `onValueChange`):
	 * typing, a menu choice, paste, undo, a queued message pulled back, the
	 * composer emptying after a send. `details.reason` says why, `details.removed`
	 * lists the removed tokens, `details.cancel()` keeps the value.
	 */
	onTokenValueChange?: (
		value: TokenInputValue,
		details: TokenInputValueChangeDetails,
	) => void
	/** The menu's line while nothing matches. @default 'No matches' */
	triggerEmptyLabel?: string
	/** The menu's line while candidates load (over any earlier results). @default 'Searching…' */
	triggerLoadingLabel?: string
	/**
	 * Runs when a message is sent, before the composer empties: Enter, the send
	 * button, a queued message dispatching (`details.queuedId`), or a steer
	 * (`steer`). `details.cancel()` keeps the draft (or the queued message).
	 */
	onSend?: (message: InputMessageSend, details: InputMessageSendDetails) => void
	/** Bottom-left action area; a function receives `{ openFilePicker, files }`. */
	leftSlot?: InputMessageSlot
	/** Bottom-right action area, before the send button. */
	rightSlot?: InputMessageSlot
	/** Rows shown before the field grows. @default 1 */
	minRows?: number
	/** Rows the field grows to before it scrolls. @default 8 */
	maxRows?: number
	/**
	 * A press on the card's empty area focuses the field.
	 *
	 * @default true
	 */
	clickToFocus?: boolean
	/** The send button's name. @default 'Send' */
	sendLabel?: string
	/** The send button's name while it stops a streaming reply. @default 'Stop' */
	stopLabel?: string
	/** The send button's name while a send joins the queue. @default 'Queue message' */
	queueLabel?: string
	/**
	 * Steering: the agent takes a message mid-reply, as Claude Code and Codex
	 * steer a running turn. With `steer` on and `status` `streaming`,
	 * Cmd/Ctrl+Enter in the field sends the draft now through `onSend` (reason
	 * `steer`), and each queued row gets a Send now button that sends that
	 * message the same way and takes it out of the queue. Plain Enter still
	 * queues. Off by default; nothing changes without it.
	 */
	steer?: boolean
	/** The queued row's Send now button: tooltip and accessible name. @default 'Send now' */
	steerLabel?: string
	/**
	 * What a queued message with no text reads as: its file count, in the row and
	 * for assistive technology. @default `1 attachment` / `n attachments`
	 */
	attachmentCountLabel?: (count: number) => string
	/** The field's name when the app gives no `aria-label`. @default 'Message' */
	fieldLabel?: string
	/** The field's placeholder while files are dragged over. @default 'Drop files here to add to chat' */
	dropLabel?: string
	/** The attachment tiles' list name. @default 'Attachments' */
	attachmentsLabel?: string
	/** The queue list's name. @default 'Queued messages' */
	queueListLabel?: string
	/**
	 * A queued row's name, given its place and its `label` (its text or file
	 * count). @default `Queued message 1 of 3: label`
	 */
	queuedItemLabel?: (position: number, total: number, label: string) => string
	/**
	 * A queued row's remove button name, given the row's `label`.
	 * @default `Remove queued message: label`
	 */
	removeQueuedLabel?: (label: string) => string
	/**
	 * What assistants of assistive technology hear when a queued message is sent
	 * as the response ends, given how many are still queued.
	 * @default `Message sent.` and, when more wait, `n still queued.`
	 */
	sentAnnouncement?: (remaining: number) => string
	/** The suggested prompts list's name. @default 'Suggested prompts' */
	suggestionsLabel?: string
	/**
	 * What assistive technology hears for the placeholder suggestion, given it.
	 * @default `Suggested prompt: text. Press Tab to fill the composer with it.`
	 */
	suggestionHint?: (suggestion: string) => string
	/**
	 * Receives the composer's `InputMessageApi` once, as it mounts: how an app's
	 * own queue view (`QueuedStack`) sends a queued message into the reply.
	 */
	apiRef?: (api: InputMessageApi) => void
	/**
	 * The attached files, controlled. Attachments are on when `files`,
	 * `defaultFiles` or `onFilesChange` is given: the card takes drops, file
	 * pastes in the field, and `openFilePicker`.
	 */
	files?: File[]
	/** The attached files at first, uncontrolled. */
	defaultFiles?: File[]
	/**
	 * Runs before files are added (picker, drop, paste) or removed, with UI SDK's
	 * FileInput details. Unaccepted types and duplicates never arrive.
	 */
	onFilesChange?: (files: File[], details: FileInputValueChangeDetails) => void
	/**
	 * Accepted types. An empty string, or a wildcard of everything, takes any
	 * file.
	 *
	 * @default 'image/png,image/jpeg,application/pdf'
	 */
	accept?: string
	/** Most files; extra ones are rejected. */
	maxFiles?: number
	/** Side of each preview tile in pixels. @default 80 */
	filePreviewSize?: number
	/**
	 * The assistant's state. Busy (`streaming`, or `submitted`: sent, nothing
	 * back yet) turns the send button into Stop (empty draft) or Queue (a draft,
	 * with the queue wired); when it goes back to `idle` or `ready` the head of
	 * the queue is sent. `error` is not busy and holds the queue: a failed reply
	 * never sends the next message by itself, and clearing the error (back to
	 * `idle` or `ready`) releases it. The four values of the AI SDK's `useChat`
	 * status pass straight through.
	 */
	status?: 'idle' | 'streaming' | 'submitted' | 'ready' | 'error'
	/** Runs on the Stop button. The app halts the response and sets `status`. */
	onStop?: (details: InputMessageStopDetails) => void
	/** The queued messages, controlled. The queue is on with `status` and one of `queue`, `defaultQueue`, `onQueueChange`. */
	queue?: QueuedMessage[]
	/** The queued messages at first, uncontrolled. */
	defaultQueue?: QueuedMessage[]
	/** Runs before the queue changes; `details.cancel()` keeps it. */
	onQueueChange?: (
		queue: QueuedMessage[],
		details: InputMessageQueueChangeDetails,
	) => void
	/**
	 * Render the built-in queue rows. `false` keeps the queue and its dispatch
	 * and leaves the rows to the app.
	 *
	 * @default true
	 */
	showQueue?: boolean
	/**
	 * Sent messages, oldest first: ArrowUp on the first line brings back the
	 * previous one, ArrowDown on the last line walks forward to the draft. A token
	 * composer recalls them as plain text: their tokens are not restored.
	 */
	history?: string[]
	/**
	 * A suggested prompt shown in place of the placeholder, with a Tab keycap,
	 * while the field is empty. Tab fills it in; it does not send.
	 */
	placeholderSuggestion?: string
	/**
	 * Suggested prompts listed under the action bar while the field is empty.
	 * ArrowDown moves a highlight into the list (focus stays in the field),
	 * ArrowUp walks back out, Enter or a click fills the prompt.
	 */
	suggestions?: string[]
	/** Pins the density step for the whole composer; omitted, the size theme. */
	size?: InputMessageStyleOptions['size']
	/** StyleX overrides on the card, composed after Glaze's. */
	styles?: StyleArg
}

type TextareaProps = ComponentProps<typeof Textarea>

/**
 * UI SDK's Textarea props, verbatim, on the field (`value` / `defaultValue` /
 * `onValueChange(value, details)` / `controller`, `placeholder`, `disabled`,
 * `name`, `aria-*`, `class`, `style`, handlers), and the composer's own.
 * `disabled` also turns off the send button and drops; the placeholder reads
 * "Drop files here to add to chat" while files are dragged over.
 */
export type InputMessageProps = Omit<
	TextareaProps,
	| keyof InputMessageOwn
	| 'autoResize'
	| 'onSubmit'
	| 'submitShortcut'
	| 'rows'
	| 'children'
> &
	InputMessageOwn

const own = [
	'triggers',
	'tokenIcon',
	'codec',
	'tokenValue',
	'defaultTokenValue',
	'onTokenValueChange',
	'triggerEmptyLabel',
	'triggerLoadingLabel',
	'onSend',
	'leftSlot',
	'rightSlot',
	'minRows',
	'maxRows',
	'clickToFocus',
	'sendLabel',
	'stopLabel',
	'queueLabel',
	'steer',
	'steerLabel',
	'attachmentCountLabel',
	'fieldLabel',
	'dropLabel',
	'attachmentsLabel',
	'queueListLabel',
	'queuedItemLabel',
	'removeQueuedLabel',
	'sentAnnouncement',
	'suggestionsLabel',
	'suggestionHint',
	'apiRef',
	'files',
	'defaultFiles',
	'onFilesChange',
	'accept',
	'maxFiles',
	'filePreviewSize',
	'status',
	'onStop',
	'queue',
	'defaultQueue',
	'onQueueChange',
	'showQueue',
	'history',
	'placeholderSuggestion',
	'suggestions',
	'size',
	'styles',
] as const

const fingerprint = (file: File) =>
	`${file.name}-${file.size}-${file.lastModified}`

/**
 * What a queued message reads as in a list: its text (a token composer's
 * tokens as their labels), else how many files it holds.
 */
export const queuedMessageLabel = (
	item: QueuedMessage,
	attachmentCountLabel: (count: number) => string = attachmentCount,
) =>
	(item.tokens ? tokenValueLabel(item.tokens).trim() : item.text) ||
	attachmentCountLabel(item.files.length)

/** The English count of attached files, `attachmentCountLabel`'s default. */
const attachmentCount = (count: number) =>
	`${count} attachment${count === 1 ? '' : 's'}`

/** A token as people read it: the trigger it came from and its label. */
const tokenText = (token: Token) => `${token.data?.trigger ?? ''}${token.label}`

/** A value as people read it, each token with its trigger (`@tokyo-1`). */
export const tokenValueLabel = (value: TokenInputValue) =>
	value
		.map((segment) =>
			typeof segment === 'string' ? segment : tokenText(segment),
		)
		.join('')

/**
 * Wraps a trigger so the token it inserts carries `data.trigger` (the chip
 * shows it before the label); the trigger's own `insert` still decides the
 * rest.
 */
const withTriggerData = (trigger: TriggerDefinition): TriggerDefinition => ({
	...trigger,
	insert: (item, details) => {
		const made = trigger.insert?.(item, details) ?? {
			type: trigger.type ?? 'mention',
			value: String(item.value),
			label: item.label,
		}
		return typeof made === 'string'
			? made
			: { ...made, data: { trigger: trigger.char, ...made.data } }
	},
})

const queuedItem = (position: number, total: number, label: string) =>
	`Queued message ${position} of ${total}: ${label}`
const removeQueuedText = (label: string) => `Remove queued message: ${label}`
const suggestionHint = (suggestion: string) =>
	`Suggested prompt: ${suggestion}. Press Tab to fill the composer with it.`

/** What a queued message adds to a send: its tokens, when it has them. */
const carried = (item: QueuedMessage) =>
	item.tokens ? { tokens: item.tokens } : {}

/**
 * Whether the caret in a token editor cannot move further `direction` (up from
 * the first line, down from the last): history recall's edge. A caret whose
 * rectangle the browser cannot measure counts as at the edge.
 */
function caretAtEdge(
	editor: HTMLElement | undefined,
	direction: 'up' | 'down',
): boolean {
	const selection = getSelection()
	if (!editor || !selection || selection.rangeCount === 0) return false
	if (!selection.isCollapsed) return false
	const range = selection.getRangeAt(0)
	if (!editor.contains(range.startContainer)) return false
	const caret = range.getClientRects()[0]
	if (!caret || caret.height === 0) return true
	const style = getComputedStyle(editor)
	const top = editor.getBoundingClientRect().top
	const paddingTop = parseFloat(style.paddingTop) || 0
	const paddingBottom = parseFloat(style.paddingBottom) || 0
	const first = top + paddingTop - editor.scrollTop
	const content = editor.scrollHeight - paddingTop - paddingBottom
	const offset = caret.top - first
	return direction === 'up'
		? offset < caret.height * 0.75
		: offset > content - caret.height * 1.75
}

/** A value without the blank edges a send trims: leading and trailing space. */
function trimTokens(value: TokenInputValue): TokenInputValue {
	const out = [...value]
	const first = out[0]
	if (typeof first === 'string') out[0] = first.trimStart()
	const last = out.at(-1)
	if (typeof last === 'string') out[out.length - 1] = last.trimEnd()
	return out.filter((segment) => segment !== '')
}

/** Calls an app handler in any of Solid's forms (a function or `[fn, data]`). */
const callHandler = (handler: unknown, event: Event) => {
	if (typeof handler === 'function') handler(event)
	else if (Array.isArray(handler) && typeof handler[0] === 'function')
		handler[0](handler[1], event)
}

const sourceOf = (event?: Event): ChangeSource => {
	if (!event) return 'programmatic'
	if (typeof KeyboardEvent !== 'undefined' && event instanceof KeyboardEvent)
		return 'keyboard'
	const pointer = (event as PointerEvent).pointerType
	if (pointer === 'mouse' || pointer === 'touch' || pointer === 'pen')
		return pointer
	return (event as MouseEvent).detail === 0 ? 'virtual' : 'mouse'
}

/** Change details in UI SDK's shape, for the composer's own callbacks. */
function details<Reason extends string>(
	reason: Reason,
	event?: Event,
): ChangeDetails<Reason> {
	let canceled = false
	return {
		reason,
		event,
		source: sourceOf(event),
		cancel: () => {
			canceled = true
		},
		get canceled() {
			return canceled
		},
	} as unknown as ChangeDetails<Reason>
}

const suggestionListbox = definePrimitive({
	name: 'composer-suggestions',
	state: () => ({ highlighted: null as string | null }),
	api: (context) => ({
		listbox: createListbox(context, {
			key: 'highlighted',
			focus: 'virtual',
			loop: () => false,
		}),
	}),
	slots: () => ({}),
})

/**
 * Fluid Functionalism InputMessage: a chat composer. A field that grows with
 * its text over an action bar (your left and right slots and a send button that
 * is also Stop and Queue while the assistant streams), attachments by drop,
 * paste or picker with removable previews, a queue of reorderable pending
 * messages that sends on the `streaming` → `idle` edge, sent-message history on
 * the arrow keys, a Tab-fillable placeholder suggestion and a list of suggested
 * prompts. The regions above and below the field open and close on their
 * measured height.
 */
export function InputMessage(props: InputMessageProps) {
	const rest = omit(
		props,
		...own,
		'class',
		'style',
		'ref',
		'controller',
		'placeholder',
		'onValueChange',
		'onKeyDown',
		'onFocus',
		'onBlur',
		'aria-label',
	)
	const controller: InputController = untrack(
		() => props.controller ?? createInputController(),
	)
	const fileController = createFileInputController()
	let textarea: HTMLTextAreaElement | undefined
	// Token mode (`triggers`): the field is UI SDK's token editor, fixed at mount.
	const tokenMode = untrack(() => props.triggers !== undefined)
	const editorRest = omit(
		rest,
		'value',
		'defaultValue',
		'disabled',
		'readonly',
		'name',
		'required',
		'form',
	) as Record<string, unknown>
	const tokenController = untrack(() => createTokenInputController())
	let editor: HTMLElement | undefined
	const fieldElement = () => (tokenMode ? editor : textarea)
	const focusField = () => {
		if (tokenMode) tokenController.focus({ at: 'end' })
		else textarea?.focus()
	}
	const [menuOpen, setMenuOpen] = createSignal(false)

	// --- value ---------------------------------------------------------------
	// Mirrors what the field shows: the controlled value, else what was typed.
	const [typed, setTyped] = createSignal(
		untrack(() => props.defaultValue ?? ''),
	)
	const [typedTokens, setTypedTokens] = createSignal<TokenInputValue>(
		untrack(() => props.tokenValue ?? props.defaultTokenValue ?? []),
	)
	const tokens = () => props.tokenValue ?? typedTokens()
	// Token mode: the value's text projection (a token is never empty text).
	const value = () =>
		tokenMode ? tokenValueLabel(tokens()) : (props.value ?? typed())
	const trimmed = () => value().trim()
	/** What a send, a queue entry or a steer carries of the draft. */
	const draft = (): { text: string; tokens?: TokenInputValue } =>
		tokenMode
			? { text: trimmed(), tokens: trimTokens(tokens()) }
			: { text: trimmed() }

	// --- files ---------------------------------------------------------------
	const supportsFiles = () =>
		props.files !== undefined ||
		props.defaultFiles !== undefined ||
		props.onFilesChange !== undefined
	const [ownFiles, setOwnFiles] = createSignal<File[]>(
		untrack(() => props.defaultFiles ?? []),
	)
	const files = () => props.files ?? ownFiles()
	// An empty accept, like the native attribute, takes any file.
	const accept = () => {
		const value = props.accept ?? DEFAULT_ACCEPT
		const tokens = value
			.split(',')
			.map((token) => token.trim())
			.filter(Boolean)
		return tokens.length === 0 || tokens.includes('*/*') ? undefined : value
	}

	// --- queue ---------------------------------------------------------------
	const supportsQueue = () =>
		props.status !== undefined &&
		(props.queue !== undefined ||
			props.defaultQueue !== undefined ||
			props.onQueueChange !== undefined)
	const [ownQueue, setOwnQueue] = createSignal<QueuedMessage[]>(
		untrack(() => props.defaultQueue ?? []),
	)
	const queue = () => props.queue ?? ownQueue()
	/** Asks the app first; writes the uncontrolled queue unless canceled. */
	const writeQueue = (
		next: QueuedMessage[],
		reason: InputMessageQueueChangeReason,
		event?: Event,
	) => {
		const d = details(reason, event)
		props.onQueueChange?.(next, d)
		if (d.canceled) return false
		if (props.queue === undefined) setOwnQueue(next)
		return true
	}

	// --- state ---------------------------------------------------------------
	const [focused, setFocused] = createSignal(false)
	const [hovered, setHovered] = createSignal(false)
	const [dragOver, setDragOver] = createSignal(false)
	const [liveMessage, setLiveMessage] = createSignal('')

	const rowLabel = (item: QueuedMessage) =>
		queuedMessageLabel(item, props.attachmentCountLabel)
	// Busy: a reply is on its way or arriving.
	const streaming = () =>
		props.status === 'streaming' || props.status === 'submitted'
	const suggestions = () => props.suggestions ?? []
	const suggestionsOpen = () => suggestions().length > 0 && value() === ''
	const clickToFocus = () => props.clickToFocus ?? true
	const canSend = () =>
		!props.disabled && (trimmed().length > 0 || files().length > 0)
	const mode = createMemo<InputMessageSendMode>(() => {
		if (!streaming()) return 'send'
		if (canSend() && supportsQueue()) return 'queue'
		return props.onStop ? 'stop' : 'send'
	})
	const showGhost = () =>
		!!props.placeholderSuggestion &&
		value() === '' &&
		!(dragOver() && supportsFiles())
	const edge = () =>
		dragOver() && supportsFiles()
			? 'drag'
			: focused()
				? 'focus'
				: hovered() && clickToFocus() && !props.disabled
					? 'hover'
					: undefined

	const listId = createUniqueId()
	const ghostHintId = createUniqueId()

	const suggestionOptions = createMemo(() => {
		const occurrences = new Map<string, number>()
		return suggestions().map((label) => {
			const occurrence = occurrences.get(label) ?? 0
			occurrences.set(label, occurrence + 1)
			return { key: JSON.stringify([label, occurrence]), props: { label } }
		})
	})
	const suggestionInstance = suggestionListbox({ id: listId })
	const listbox = suggestionInstance.api.listbox
	const [suggestionState, setSuggestionState] = createSignal(
		suggestionInstance.get(),
		{ ownedWrite: true },
	)
	const unsubscribeSuggestions = suggestionInstance.subscribe(() =>
		setSuggestionState(suggestionInstance.get()),
	)
	onCleanup(() => {
		unsubscribeSuggestions()
		suggestionInstance.destroy()
	})
	const highlighted = () => {
		if (!suggestionsOpen()) return undefined
		const key = suggestionState().highlighted
		return suggestionOptions().find((option) => option.key === key)
	}
	const activeSuggestionId = () =>
		highlighted() ? listbox.activeId(suggestionState()) : undefined
	const clearSuggestion = () => listbox.highlight(null)
	createEffect(suggestionsOpen, (open) => {
		if (!open) clearSuggestion()
	})

	const focusEnd = () =>
		requestAnimationFrame(() => {
			if (tokenMode) return tokenController.focus({ at: 'end' })
			if (!textarea) return
			textarea.focus()
			textarea.setSelectionRange(textarea.value.length, textarea.value.length)
		})
	/**
	 * A text, as the field's write: a token composer reads tokens back out of it.
	 * A controller write is UI SDK's `imperative`, which carries no event (the
	 * key or click that led here is not part of its vocabulary).
	 */
	const show = (content: string | TokenInputValue) =>
		tokenMode
			? tokenController.setValue(
					typeof content === 'string' ? [content] : content,
				)
			: controller.setValue(
					typeof content === 'string' ? content : toLabel(content),
				)
	/** Shows `content` in the field as the controller's write (`imperative`). */
	const fill = (content: string | TokenInputValue) => {
		clearSuggestion()
		const done = show(content)
		history.reset()
		focusEnd()
		return done
	}

	// History entries are the sent `text`. A token composer recalls them as plain
	// text (readable form, tokens not restored); a queued message keeps its tokens.
	const history = createInputHistory<string>({
		entries: () => props.history,
		read: () => value(),
		write: (text) => show(text),
		atEdge: tokenMode
			? (direction) => caretAtEdge(editor, direction)
			: undefined,
	})

	// --- sending -------------------------------------------------------------
	const clearComposer = () => {
		if (tokenMode) tokenController.clear()
		else controller.clear()
		if (supportsFiles()) fileController.clear()
	}
	const send = (reason: 'submit-key' | 'send-press', event?: Event) => {
		if (!canSend()) return
		// While streaming with the queue wired, a submit enqueues the draft.
		if (streaming() && supportsQueue()) {
			const item: QueuedMessage = {
				id: nextQueuedId(),
				...draft(),
				files: [...files()],
			}
			if (!writeQueue([...queue(), item], 'enqueue', event)) return
			clearComposer()
			focusField()
			return
		}
		const d = details(reason, event) as InputMessageSendDetails
		props.onSend?.({ ...draft(), files: [...files()] }, d)
		if (d.canceled) return
		clearComposer()
		history.reset()
	}
	// Steer: send into the running reply (`steer` on, `status` streaming).
	const canSteer = () => !!props.steer && streaming()
	const steerDraft = (event: Event) => {
		if (!canSteer() || !canSend()) return
		const d = details('steer', event) as InputMessageSendDetails
		props.onSend?.({ ...draft(), files: [...files()] }, d)
		if (d.canceled) return
		clearComposer()
		history.reset()
	}
	const steerQueued = (id: string, event?: Event) => {
		if (!canSteer() || !supportsQueue() || props.disabled) return false
		const item = queue().find((entry) => entry.id === id)
		if (!item) return false
		const d = details('steer', event) as InputMessageSendDetails
		d.queuedId = item.id
		props.onSend?.(
			{ text: item.text, files: [...item.files], ...carried(item) },
			d,
		)
		if (d.canceled) return false
		writeQueue(
			queue().filter((entry) => entry.id !== item.id),
			'steer',
			event,
		)
		return true
	}
	untrack(() => props.apiRef)?.({ steer: steerQueued })

	// Auto-dispatch: when busy ends (idle or ready) send the head of the queue.
	// The app sets `status` back to streaming in `onSend`, which re-arms it. The
	// dispatch runs after the flush that saw the edge: it is the app's next
	// write, not a relay inside this effect.
	const dispatchHead = () => {
		if (!supportsQueue()) return
		const [next, ...remaining] = queue()
		if (!next) return
		if (!writeQueue(remaining, 'dispatch')) return
		const d = details('queue-dispatch') as InputMessageSendDetails
		d.queuedId = next.id
		props.onSend?.({ text: next.text, files: next.files, ...carried(next) }, d)
		setLiveMessage(
			props.sentAnnouncement
				? props.sentAnnouncement(remaining.length)
				: `Message sent.${remaining.length ? ` ${remaining.length} still queued.` : ''}`,
		)
	}
	// Released when a reply ends, and when an error is cleared: otherwise the
	// queue stayed parked after an error and the next typed message went out
	// ahead of the older queued ones.
	let wasBusy = untrack(streaming)
	let wasError = untrack(() => props.status) === 'error'
	createEffect(
		() => ({ status: props.status, busy: streaming() }),
		({ status, busy }) => {
			const released = !busy && status !== 'error' && (wasBusy || wasError)
			wasBusy = busy
			wasError = status === 'error'
			if (released) queueMicrotask(dispatchHead)
		},
	)

	const editQueued = (item: QueuedMessage, event: Event) => {
		if (
			!writeQueue(
				queue().filter((entry) => entry.id !== item.id),
				'edit',
				event,
			)
		)
			return
		fill(tokenMode && item.tokens ? item.tokens : item.text)
		if (supportsFiles())
			fileController.setValue(
				props.maxFiles == null
					? item.files
					: item.files.slice(0, props.maxFiles),
			)
	}
	const removeQueued = (item: QueuedMessage, event: Event) =>
		writeQueue(
			queue().filter((entry) => entry.id !== item.id),
			'remove-press',
			event,
		)
	const moveQueued = (item: QueuedMessage, step: -1 | 1, event: Event) => {
		const list = queue()
		const from = list.findIndex((entry) => entry.id === item.id)
		const to = from + step
		if (from < 0 || to < 0 || to >= list.length) return
		const next = [...list]
		;[next[from], next[to]] = [next[to]!, next[from]!]
		writeQueue(next, 'move-key', event)
	}

	// --- keys ----------------------------------------------------------------
	const onKeyDown = (event: KeyboardEvent) => {
		if (event.defaultPrevented || event.isComposing) return
		// An open trigger menu owns Enter, Tab, the arrows and Escape.
		if (menuOpen()) return
		if (
			event.key === 'Enter' &&
			(event.metaKey || event.ctrlKey) &&
			!event.shiftKey &&
			!event.altKey &&
			canSteer()
		) {
			event.preventDefault()
			steerDraft(event)
			return
		}
		const plain =
			!event.shiftKey && !event.altKey && !event.metaKey && !event.ctrlKey
		if (suggestionsOpen() && plain) {
			const option = highlighted()
			if (event.key === 'ArrowDown' || (event.key === 'ArrowUp' && option)) {
				if (event.key === 'ArrowUp' && option === suggestionOptions()[0]) {
					event.preventDefault()
					clearSuggestion()
				} else listbox.keydown(event)
				return
			}
			if (option && (event.key === 'Enter' || event.key === 'Escape')) {
				event.preventDefault()
				if (event.key === 'Enter') fill(option.props.label)
				else clearSuggestion()
				return
			}
		}
		if (
			event.key === 'Tab' &&
			!event.shiftKey &&
			props.placeholderSuggestion &&
			value() === ''
		) {
			event.preventDefault()
			fill(props.placeholderSuggestion)
			return
		}
		if (plain && history.keydown(event)) event.preventDefault()
	}

	// --- pointer -------------------------------------------------------------
	const onCardMouseDown = (event: MouseEvent) => {
		if (!clickToFocus() || props.disabled) return
		const target = event.target as HTMLElement
		if (target === fieldElement()) return
		if (tokenMode && editor?.contains(target)) return
		if (
			target.closest(
				'button, a, input, select, textarea, [contenteditable], [role="button"], [role="option"], li',
			)
		)
			return
		event.preventDefault()
		focusField()
	}
	const isFileDrag = (event: DragEvent) =>
		!!event.dataTransfer &&
		Array.from(event.dataTransfer.types).includes('Files')

	const slotContext: InputMessageSlotContext = {
		openFilePicker: () => {
			fileController.open()
		},
		get files() {
			return files()
		},
	}
	// A Solid 2 control-flow or context-provider component (such as `<Menu>`)
	// evaluates to a 0-arity reactive accessor function. Only invoke functions
	// that declare a context parameter; 0-arity accessors must pass through to
	// JSX insertion so `insert` tracks them in a child scope rather than
	// re-reading `props.leftSlot` / `props.rightSlot` and remounting the slot.
	const slot = (content: InputMessageSlot | undefined): JSX.Element =>
		typeof content === 'function' && content.length > 0
			? content(slotContext)
			: (content as JSX.Element)

	// What a closing region keeps showing while its panel animates out.
	const lastFiles = createMemo<File[]>((previous) =>
		files().length ? files() : (previous ?? []),
	)
	const lastQueue = createMemo<QueuedMessage[]>((previous) =>
		queue().length ? queue() : (previous ?? []),
	)
	const lastSuggestions = createMemo(
		(previous: ReturnType<typeof suggestionOptions> = []) =>
			suggestions().length ? suggestionOptions() : previous,
	)

	// The look is derived once, in a memo: the parts read it per attachment,
	// queued row and suggestion, and a prop an app writes as a conditional
	// expression with a call (`size={auto ? undefined : size()}`) compiles to
	// a memo created at each read, which shifts the server's and the client's
	// hydration ids apart.
	const m = createMemo(() =>
		inputMessageStyle({
			size: props.size,
			clickable: clickToFocus(),
			disabled: !!props.disabled,
			minRows: props.minRows,
			maxRows: props.maxRows,
		}),
	)

	const tiles = motion((element: HTMLElement) =>
		attachComposerItems(element, { popScale: 0.9 }),
	)
	const rows = motion((element: HTMLElement) =>
		attachComposerItems(element, {
			onReorder: (keys, event) => {
				const byId = new Map(queue().map((item) => [item.id, item]))
				const next = keys
					.map((key) => byId.get(key))
					.filter((item): item is QueuedMessage => !!item)
				if (next.length === queue().length) writeQueue(next, 'drag', event)
			},
		}),
	)
	const suggestionList = motion((element: HTMLElement) =>
		attachFluidHover(element, {
			highlight: m().highlight(),
			follow: 'data-highlighted',
			onActiveChange: (index) => {
				const option = index == null ? undefined : suggestionOptions()[index]
				if (option && suggestionsOpen()) listbox.highlight(option.key)
			},
		}),
	)

	const textareaField = () => (
		<Textarea
			{...rest}
			{...withStyleX(() => m().textarea(), props)}
			ref={(element: HTMLTextAreaElement) => {
				// focusEnd, click-to-focus and history act on this element.
				textarea = element
				if (typeof props.ref === 'function')
					(props.ref as (element: HTMLTextAreaElement) => void)(element)
			}}
			controller={controller}
			autoResize
			submitShortcut="enter"
			onSubmit={(_, submit) => send('submit-key', submit.event)}
			rows={props.minRows ?? 1}
			aria-label={
				props['aria-label'] ??
				(props['aria-labelledby'] ? undefined : (props.fieldLabel ?? 'Message'))
			}
			aria-describedby={
				[showGhost() ? ghostHintId : null, props['aria-describedby']]
					.filter(Boolean)
					.join(' ') || undefined
			}
			aria-controls={suggestionsOpen() ? listId : props['aria-controls']}
			aria-activedescendant={activeSuggestionId()}
			placeholder={
				dragOver() && supportsFiles()
					? (props.dropLabel ?? 'Drop files here to add to chat')
					: props.placeholderSuggestion
						? undefined
						: (props.placeholder ?? 'Ask me anything…')
			}
			onValueChange={(next, change) => {
				props.onValueChange?.(next, change)
				if (change.canceled) return
				setTyped(next)
				if (change.reason === 'input-change') clearSuggestion()
			}}
			onKeyDown={chain(props.onKeyDown, onKeyDown)}
			onFocus={(event: FocusEvent) => {
				callHandler(props.onFocus, event)
				setFocused(true)
			}}
			onBlur={(event: FocusEvent) => {
				callHandler(props.onBlur, event)
				setFocused(false)
				clearSuggestion()
			}}
		/>
	)

	// A chip in the prose: its glyph by `tokenIcon`, its label (the trigger and
	// the name), neutral; the selected one is ringed (`data-selected`).
	const renderToken = (token: Token) => {
		const Icon = dynamic(() => props.tokenIcon?.(token))
		return (
			<TokenInputToken {...m().mention()}>
				<Show when={props.tokenIcon?.(token)}>
					<Icon {...decorative} {...m().mentionIcon()} />
				</Show>
				<span {...m().mentionText()}>{tokenText(token)}</span>
			</TokenInputToken>
		)
	}
	const triggerType = (char: string | null) =>
		props.triggers?.find((trigger) => trigger.char === char)?.type ?? 'mention'

	const tokenField = () => (
		<TokenInput
			controller={tokenController}
			value={tokens()}
			codec={props.codec}
			disabled={!!props.disabled}
			readOnly={!!props.readonly}
			name={typeof props.name === 'string' ? props.name : undefined}
			required={!!props.required}
			form={typeof props.form === 'string' ? props.form : undefined}
			submitShortcut="enter"
			onSubmit={(_, submit) => send('submit-key', submit.event)}
			renderToken={renderToken}
			onValueChange={(next, change) => {
				props.onTokenValueChange?.(next, change)
				if (change.canceled) return
				setTypedTokens(next)
				if (change.reason === 'input-change') clearSuggestion()
			}}
		>
			<TokenInputEditor
				{...editorRest}
				{...withStyleX<TokenInputEditorState>(
					() => m().tokenEditor(),
					props as never,
				)}
				ref={(element: HTMLElement) => {
					// click-to-focus, history and the file paste act on this element.
					editor = element
					if (typeof props.ref === 'function')
						(props.ref as unknown as (element: HTMLElement) => void)(element)
				}}
				aria-label={
					props['aria-label'] ??
					(props['aria-labelledby']
						? undefined
						: (props.fieldLabel ?? 'Message'))
				}
				aria-describedby={
					[showGhost() ? ghostHintId : null, props['aria-describedby']]
						.filter(Boolean)
						.join(' ') || undefined
				}
				aria-controls={suggestionsOpen() ? listId : undefined}
				aria-activedescendant={activeSuggestionId()}
				placeholder={
					dragOver() && supportsFiles()
						? (props.dropLabel ?? 'Drop files here to add to chat')
						: props.placeholderSuggestion
							? undefined
							: typeof props.placeholder === 'string'
								? props.placeholder
								: 'Ask me anything…'
				}
				onKeyDown={chain<HTMLElement, KeyboardEvent>(
					props.onKeyDown as never,
					onKeyDown,
				)}
				onFocus={(event: FocusEvent) => {
					callHandler(props.onFocus, event)
					setFocused(true)
				}}
				onBlur={(event: FocusEvent) => {
					callHandler(props.onBlur, event)
					setFocused(false)
					clearSuggestion()
				}}
			/>
			<TriggerMenu
				triggers={(props.triggers ?? []).map(withTriggerData)}
				onOpenChange={(open) => setMenuOpen(open)}
			>
				<TriggerMenuStatus />
				<TriggerMenuContent>
					<TriggerMenuEmpty>
						{(state) =>
							state.loading
								? (props.triggerLoadingLabel ?? 'Searching…')
								: state.empty
									? (props.triggerEmptyLabel ?? 'No matches')
									: null
						}
					</TriggerMenuEmpty>
					<TriggerMenuList>
						{(state) => (
							<MentionRows
								items={state.items}
								token={(item, group) => ({
									type: triggerType(state.trigger),
									value: String(item.value),
									label: item.label,
									data: { trigger: state.trigger, group },
								})}
								icon={props.tokenIcon}
							/>
						)}
					</TriggerMenuList>
				</TriggerMenuContent>
			</TriggerMenu>
		</TokenInput>
	)

	// --- markup --------------------------------------------------------------
	const body = () => (
		<>
			<Collapsible
				{...m().region()}
				open={supportsFiles() && files().length > 0}
			>
				<CollapsiblePanel {...m().panel()}>
					<div
						{...m().files()}
						ref={tiles}
						role="list"
						aria-label={props.attachmentsLabel ?? 'Attachments'}
					>
						<For each={lastFiles()} keyed={fingerprint}>
							{(file) => (
								<FileInputItem
									{...m().tile()}
									file={file()}
									data-item-key={fingerprint(file())}
								>
									<FileThumbnail
										file={file()}
										size={props.filePreviewSize ?? 80}
										styles={inputMessageTileThumb}
									/>
									<FileInputItemRemove {...m().tileRemove()} file={file()}>
										<IconX size={12} stroke-width={2} {...m().glyph()} />
									</FileInputItemRemove>
								</FileInputItem>
							)}
						</For>
					</div>
				</CollapsiblePanel>
			</Collapsible>

			<Collapsible
				{...m().region()}
				open={
					supportsQueue() && (props.showQueue ?? true) && queue().length > 0
				}
			>
				<CollapsiblePanel {...m().panel()}>
					<ul
						{...m().queue()}
						ref={rows}
						aria-label={props.queueListLabel ?? 'Queued messages'}
					>
						<For each={lastQueue()} keyed={(item) => item.id}>
							{(item, index) => (
								<li
									{...m().row()}
									data-item-key={item().id}
									tabindex={0}
									aria-label={(props.queuedItemLabel ?? queuedItem)(
										index() + 1,
										lastQueue().length,
										rowLabel(item()),
									)}
									onDblClick={(event) => editQueued(item(), event)}
									onKeyDown={(event) => {
										if (event.key === 'Enter' || event.key === 'F2') {
											event.preventDefault()
											editQueued(item(), event)
										} else if (
											event.key === 'Delete' ||
											event.key === 'Backspace'
										) {
											event.preventDefault()
											removeQueued(item(), event)
										} else if (
											event.altKey &&
											(event.key === 'ArrowUp' || event.key === 'ArrowDown')
										) {
											event.preventDefault()
											moveQueued(
												item(),
												event.key === 'ArrowUp' ? -1 : 1,
												event,
											)
										}
									}}
								>
									<Show when={item().files.length > 0}>
										<span {...m().rowFiles()}>
											<IconImage size={13} {...m().glyph()} />
											<Show when={item().text}>
												<span {...m().count()}>{item().files.length}</span>
											</Show>
										</span>
									</Show>
									<span {...m().label()}>{rowLabel(item())}</span>
									<Show when={canSteer()}>
										<button
											type="button"
											tabindex={-1}
											aria-label={`${props.steerLabel ?? 'Send now'}: ${rowLabel(item())}`}
											title={props.steerLabel ?? 'Send now'}
											onDblClick={(event) => event.stopPropagation()}
											onClick={(event) => {
												event.stopPropagation()
												steerQueued(item().id, event)
											}}
											{...m().rowSteer()}
										>
											<IconArrowUp
												size={13}
												stroke-width={2.5}
												{...m().glyph()}
											/>
										</button>
									</Show>
									<button
										type="button"
										tabindex={-1}
										aria-label={(props.removeQueuedLabel ?? removeQueuedText)(
											rowLabel(item()),
										)}
										onDblClick={(event) => event.stopPropagation()}
										onClick={(event) => {
											event.stopPropagation()
											removeQueued(item(), event)
										}}
										{...m().rowRemove()}
									>
										<IconX size={13} stroke-width={2} {...m().glyph()} />
									</button>
								</li>
							)}
						</For>
					</ul>
				</CollapsiblePanel>
			</Collapsible>

			<div {...m().field()}>
				<Show when={tokenMode} fallback={textareaField()}>
					{tokenField()}
				</Show>
				<Show when={showGhost()}>
					<div aria-hidden="true" {...m().ghost()}>
						<span {...m().ghostLine()}>
							<span {...m().ghostText()}>{props.placeholderSuggestion}</span>
							<kbd {...m().kbd()}>Tab</kbd>
						</span>
					</div>
					<span id={ghostHintId} {...m().srOnly()}>
						{(props.suggestionHint ?? suggestionHint)(
							props.placeholderSuggestion!,
						)}
					</span>
				</Show>
			</div>

			<div {...m().footer()}>
				<div {...m().slot()}>{slot(props.leftSlot)}</div>
				<div {...m().slotEnd()}>
					{slot(props.rightSlot)}
					<button
						type="button"
						{...m().send()}
						onClick={(event) => {
							if (mode() === 'stop')
								props.onStop?.(details('stop-press', event))
							else send('send-press', event)
						}}
						disabled={mode() === 'stop' ? !!props.disabled : !canSend()}
						aria-label={
							mode() === 'stop'
								? (props.stopLabel ?? 'Stop')
								: mode() === 'queue'
									? (props.queueLabel ?? 'Queue message')
									: (props.sendLabel ?? 'Send')
						}
					>
						<span {...m().sendCell()} aria-hidden="true">
							<span
								{...m().sendGlyph()}
								data-shown={mode() !== 'stop' ? '' : undefined}
							>
								<IconArrowUp {...m().sendIcon()} />
							</span>
							<span
								{...m().sendGlyph()}
								data-shown={mode() === 'stop' ? '' : undefined}
							>
								<span {...m().stopSquare()} />
							</span>
						</span>
					</button>
				</div>
			</div>

			<Collapsible {...m().region()} open={suggestionsOpen()}>
				<CollapsiblePanel {...m().panel(...inputMessageSuggestionsPanel)}>
					<div
						{...m().suggestions()}
						ref={suggestionList}
						role="listbox"
						id={listId}
						aria-label={props.suggestionsLabel ?? 'Suggested prompts'}
					>
						<For each={lastSuggestions()} keyed={(option) => option.key}>
							{(option, index) => {
								const bindOption = motion((element: HTMLDivElement) =>
									listbox.bind(element, untrack(option)),
								)
								return (
									<div
										{...m().suggestion()}
										{...fluidHoverIndex(index())}
										id={listbox.attrs(suggestionState(), option()).id}
										data-highlighted={
											option().key === highlighted()?.key ? '' : undefined
										}
										ref={bindOption}
										role="option"
										aria-selected={
											option().key === highlighted()?.key ? 'true' : 'false'
										}
										onMouseDown={(event) => event.preventDefault()}
										onClick={() => fill(option().props.label)}
									>
										<span {...m().label()}>{option().props.label}</span>
										<Show
											when={index() === 0 && !highlighted()}
											fallback={
												<IconCornerDownLeft
													size={13}
													data-shown={
														option().key === highlighted()?.key ? '' : undefined
													}
													{...m().suggestionIcon()}
												/>
											}
										>
											<IconArrowDown size={13} {...m().suggestionHint()} />
										</Show>
									</div>
								)
							}}
						</For>
					</div>
				</CollapsiblePanel>
			</Collapsible>

			<span role="status" aria-live="polite" {...m().srOnly()}>
				{liveMessage()}
			</span>
		</>
	)

	const cardProps = () => ({
		...m().root(props.styles),
		'data-edge': edge(),
		'data-disabled': props.disabled ? '' : undefined,
		'aria-disabled': props.disabled ? ('true' as const) : undefined,
		onMouseDown: onCardMouseDown,
		onMouseEnter: () => setHovered(true),
		onMouseLeave: () => setHovered(false),
		onDragOver: (event: DragEvent) => {
			if (!props.disabled && isFileDrag(event)) setDragOver(true)
		},
		onDragLeave: (event: DragEvent) => {
			const next = event.relatedTarget as Node | null
			if (next && (event.currentTarget as HTMLElement).contains(next)) return
			setDragOver(false)
		},
		onDrop: () => setDragOver(false),
	})

	return (
		<Show
			when={supportsFiles()}
			fallback={<div {...cardProps()}>{body()}</div>}
		>
			<FileInput
				controller={fileController}
				multiple={props.maxFiles == null || props.maxFiles > 1}
				accept={accept()}
				maxFiles={props.maxFiles}
				disabled={!!props.disabled}
				value={files()}
				validate={(file, batch) => {
					const key = fingerprint(file)
					if (
						files().some((other) => fingerprint(other) === key) ||
						batch.accepted.some((other) => fingerprint(other) === key)
					)
						return 'duplicate'
				}}
				onValueChange={(next, change) => {
					props.onFilesChange?.(next, change)
					if (change.canceled) return
					if (props.files === undefined) setOwnFiles(next)
				}}
				{...m().region()}
			>
				<FileInputDropzone {...cardProps()} pasteTarget={() => fieldElement()}>
					{body()}
				</FileInputDropzone>
			</FileInput>
		</Show>
	)
}

/** The menu's candidates as Glaze rows, groups and separators, with their glyphs. */
function MentionRows(props: {
	items: TriggerMenuData<unknown>
	token: (item: TriggerMenuDataItem<unknown>, group?: string) => Token
	icon?: (token: Token) => IconComponent | undefined
}) {
	return (
		<For each={props.items}>
			{(entry) => {
				if (typeof entry === 'string')
					return <TriggerMenuItem value={entry} label={entry} />
				if ('type' in entry && entry.type === 'separator')
					return <TriggerMenuSeparator />
				if ('type' in entry && entry.type === 'group')
					return (
						<TriggerMenuGroup>
							<Show when={entry.label}>
								<TriggerMenuGroupLabel>{entry.label}</TriggerMenuGroupLabel>
							</Show>
							<MentionRows
								items={entry.items as TriggerMenuData<unknown>}
								token={(item) => props.token(item, entry.label)}
								icon={props.icon}
							/>
						</TriggerMenuGroup>
					)
				const item = entry as TriggerMenuDataItem<unknown>
				return (
					<TriggerMenuItem<unknown>
						value={item.value}
						label={item.label}
						keywords={item.keywords}
						disabled={item.disabled}
						icon={props.icon?.(props.token(item))}
					/>
				)
			}}
		</For>
	)
}

export { createInputController } from '@ui-sdk/solid/textarea'
export type { InputController } from '@ui-sdk/solid/textarea'
