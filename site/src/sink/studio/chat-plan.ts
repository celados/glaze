// Ported from vercel-labs/ui apps/docs/app/sink/tiles/studio.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are official.
import { createStickToBottom, definePrimitive } from '@ui-sdk/core'
import { createParts } from '@ui-sdk/solid/primitive'

import { reduced } from './helpers'

type Message = {
	id: number
	from: 'me' | 'them'
	text: string
	time: string
	fresh?: boolean
}

const CHAT: Message[] = [
	{
		id: 1,
		from: 'them',
		text: 'Kiln’s loaded. Firing starts at 6 tomorrow.',
		time: '17:42',
	},
	{
		id: 2,
		from: 'me',
		text: 'Did the celadon test tiles go in?',
		time: '17:44',
	},
	{
		id: 3,
		from: 'them',
		text: 'Top shelf, left side. Fingers crossed.',
		time: '17:45',
	},
	{
		id: 4,
		from: 'me',
		text: 'I’ll bring boards for the open day.',
		time: '17:51',
	},
	{
		id: 5,
		from: 'them',
		text: 'Can you grab 20 kg of buff stoneware?',
		time: '17:52',
	},
	{
		id: 6,
		from: 'them',
		text: 'The speckled clay bloated last time.',
		time: '17:52',
	},
	{ id: 7, from: 'me', text: 'On it. See you at 9?', time: '17:58' },
	{
		id: 8,
		from: 'them',
		text: '9 works. Doors open to visitors at 11.',
		time: '18:01',
	},
]
const REPLIES = [
	'Cone 6 reached. Holding for 15 minutes.',
	'Cooling now. Don’t open it before noon!',
	'Peeked anyway. The celadon came out glassy.',
	'One tile cracked, the rest are perfect.',
	'Bring the wide shelf for the display.',
]
const time = () =>
	new Intl.DateTimeFormat('en-GB', {
		hour: '2-digit',
		minute: '2-digit',
	}).format(new Date())

const thread = definePrimitive({
	name: 'st-thread',
	state: () => ({
		messages: CHAT,
		draft: '',
		replies: 0,
		newBelow: 0,
		following: true,
		atBottom: true,
		unseen: false,
	}),
	api: (context) => {
		const { store } = context
		const stick = createStickToBottom({ threshold: 48 })
		context.onDestroy(
			stick.subscribe(() => {
				const next = stick.get()
				store.set({
					...next,
					newBelow: next.following ? 0 : store.get().newBelow,
				})
			}),
		)
		let id = CHAT.length
		const add = (from: Message['from'], text: string) => {
			const { messages, newBelow } = store.get()
			store.set({
				messages: [
					...messages,
					{ id: ++id, from, text, time: time(), fresh: true },
				],
				newBelow: stick.get().following ? 0 : newBelow + 1,
			})
		}
		return {
			stick,
			type: (draft: string) => store.set({ draft }),
			send() {
				const text = store.get().draft.trim()
				if (!text) {
					return
				}
				store.set({ draft: '' })
				stick.scrollToBottom()
				add('me', text)
			},
			reply() {
				const { replies } = store.get()
				store.set({ replies: replies + 1 })
				add('them', REPLIES[replies % REPLIES.length])
			},
			jump: () =>
				stick.scrollToBottom({ behavior: reduced() ? 'auto' : 'smooth' }),
		}
	},
	slots: (slot) => ({
		root: slot<
			object,
			{
				messages: Message[]
				following: boolean
				newBelow: number
				draft: string
			}
		>({
			state: (state) => ({
				messages: state.messages,
				following: state.following,
				newBelow: state.newBelow,
				draft: state.draft,
			}),
		}),
		log: slot({
			attrs: () => ({
				role: 'log',
				tabindex: '0',
			}),
			bind: (el, { api }) => api.stick.connect(el),
		}),
		input: slot({
			attrs: (state) => ({ value: state.draft, autocomplete: 'off' }),
			on: {
				input: (event, { api }) =>
					api.type((event.target as HTMLInputElement).value),
				keydown: (event, { api }) => {
					if (event.key !== 'Enter' || event.isComposing) {
						return
					}
					event.preventDefault()
					api.send()
				},
			},
		}),
		send: slot({
			attrs: (state) => ({
				type: 'button',
				disabled: state.draft.trim() ? undefined : '',
			}),
			press: ({ api }) => api.send(),
		}),
		reply: slot({
			attrs: () => ({ type: 'button' }),
			press: ({ api }) => api.reply(),
		}),
		jump: slot({
			attrs: (state) => ({
				type: 'button',
				tabindex: state.newBelow ? undefined : '-1',
				'aria-hidden': state.newBelow ? undefined : 'true',
				'data-visible': state.newBelow ? '' : undefined,
			}),
			press: ({ api }) => api.jump(),
		}),
	}),
})

export const ThreadParts = createParts(thread, {
	root: 'div',
	log: 'div',
	input: 'input',
	send: 'button',
	reply: 'button',
	jump: 'button',
})
