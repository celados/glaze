// Content of the FF InputMessage docs page (upstream app/docs/input-message/page.tsx,
// queued-chat-demo.tsx, lib/preset/input-message-options.ts): the Playground's
// controls and demo copy, the suggestions, the models and the queued demo's seed.
// Shared by the Glaze stories (stories/fluid/input-message.stories.tsx,
// input-message-docs.tsx) and the reference cases
// (reference/docs/input-message.tsx keeps the page's JSX). Framework-free.

/**
 * The Playground in its default state (FF `INPUT_MESSAGE_DEFAULT_STATE`); also
 * the Storybook args (Controls) of its story.
 */
export const inputMessageDocsDefaults = {
	suggestion: true,
	suggestionsOn: true,
	historyOn: true,
	attachments: false,
	minRows: 1,
	disabled: false,
	leftSlot: true,
	rightSlot: false,
	status: 'off',
} as const satisfies Record<string, string | number | boolean>

export type InputMessageDocsArgs = {
	suggestion: boolean
	suggestionsOn: boolean
	historyOn: boolean
	attachments: boolean
	minRows: number
	disabled: boolean
	leftSlot: boolean
	rightSlot: boolean
	status: 'off' | 'idle' | 'streaming'
}

/** `IM_SUGGESTIONS`. */
export const inputMessageSuggestions = [
	'What is Fluid Functionalism about?',
	'How does Micka tune the springs behind these animations?',
	'Install the InputMessage component in my project',
	'Draft a short thank-you note to Micka for the library',
] as const

/** `IM_PLACEHOLDER_PROMPT`. */
export const inputMessagePlaceholderPrompt =
	'Why is every other input box so stiff?'

/** `IM_SEED_MESSAGE`: the transcript's first message and ArrowUp's history. */
export const inputMessageSeedMessage = 'Make my input box feel less stiff'

/** The Right Slot / Playground model button's label. */
export const inputMessagePlaygroundModel = 'Sonnet 5'
export const inputMessageRightSlotModel = 'Sonnet 4.6'

/** The queued demo's model picker. */
export const inputMessageModels = [
	'Sonnet 5',
	'Sonnet 4.6',
	'Sonnet 4.5',
	'Haiku 4',
] as const

/** The Send Handler demo's placeholder. */
export const inputMessageSendHandlerPlaceholder =
	'Press Enter to send. Shift+Enter for newline.'

/** The Queued messages demo's placeholder. */
export const inputMessageQueuedPlaceholder =
	'Send while I’m responding to queue a message…'

/** The queued demo's seed: the first turn and the three queued messages. */
export const inputMessageQueuedSeed = {
	turn: 'Help me polish the dashboard design',
	queue: [
		{ text: 'Match these mockups', attachments: true },
		{ text: 'Tighten the spacing', attachments: false },
		{
			text: 'Audit the color contrast across the dashboard and suggest accessible token values',
			attachments: false,
		},
	],
} as const

/** The assistant's reply the queued demo streams (`respond`). */
export const inputMessageReply = (text: string) =>
	`Replying to “${text}”. Here's a fuller answer that streams in a word at a time so you can watch the queue release the next message.`

/**
 * The fixed frame each demo is reviewed in (the docs page's preview box):
 * `w-full max-w-xl` is 576px; the floating composers fill a box of a fixed
 * height (`h-[560px]` Playground, `h-[440px]` Attachments and Queued
 * messages).
 */
export const inputMessageDocsFrames = {
	playground: { width: 576, height: 560 },
	basic: { width: 576 },
	suggestions: { width: 576 },
	attachments: { width: 576, height: 440 },
	queued: { width: 576, height: 440 },
	leftSlot: { width: 576 },
	rightSlot: { width: 576 },
	sendHandler: { width: 576 },
	disabled: { width: 576 },
} as const
