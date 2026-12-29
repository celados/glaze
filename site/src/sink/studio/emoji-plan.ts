// Ported from vercel-labs/ui apps/docs/app/sink/tiles/studio.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0). The primitive is copied unchanged; only the imports are official.
import {
	announce,
	createGridFocus,
	definePrimitive,
	type GridCell,
} from '@ui-sdk/core'
import { fuzzyScore } from '@ui-sdk/core/text-match'
import { createParts } from '@ui-sdk/solid/primitive'

export const EMOJI: [string, string, string][] = [
	['😀', 'grinning face', 'smile happy'],
	['😂', 'face with tears of joy', 'laugh lol'],
	['🥹', 'face holding back tears', 'grateful touched'],
	['😍', 'smiling face with heart eyes', 'love crush'],
	['😎', 'smiling face with sunglasses', 'cool'],
	['🤔', 'thinking face', 'hmm wonder'],
	['🫡', 'saluting face', 'yes sir ok'],
	['😴', 'sleeping face', 'tired zzz'],
	['🥳', 'partying face', 'party celebrate birthday'],
	['😭', 'loudly crying face', 'sad sob'],
	['😤', 'face with steam from nose', 'proud determined'],
	['🤯', 'exploding head', 'mind blown shocked'],
	['👍', 'thumbs up', 'yes approve like'],
	['👎', 'thumbs down', 'no dislike'],
	['👏', 'clapping hands', 'applause bravo'],
	['🙌', 'raising hands', 'hooray celebrate'],
	['🙏', 'folded hands', 'please thanks'],
	['💪', 'flexed biceps', 'strong'],
	['👀', 'eyes', 'look see watching'],
	['🫶', 'heart hands', 'love thanks'],
	['❤️', 'red heart', 'love'],
	['🔥', 'fire', 'hot lit'],
	['⭐', 'star', 'favorite'],
	['🎉', 'party popper', 'celebrate tada party'],
	['🚀', 'rocket', 'ship launch fast'],
	['✅', 'check mark button', 'done yes complete'],
	['❌', 'cross mark', 'no wrong'],
	['💯', 'hundred points', 'perfect score'],
	['💡', 'light bulb', 'idea'],
	['🐛', 'bug', 'insect issue'],
	['🧪', 'test tube', 'experiment test'],
	['📌', 'pushpin', 'pin important'],
	['⏰', 'alarm clock', 'time late reminder'],
	['☕', 'hot beverage', 'coffee tea'],
	['🍕', 'pizza', 'food'],
	['🌮', 'taco', 'food'],
	['🍩', 'doughnut', 'donut food sweet'],
	['🐶', 'dog face', 'puppy pet'],
	['🐱', 'cat face', 'kitten pet'],
	['🌈', 'rainbow', 'pride colors'],
	['☀️', 'sun', 'sunny weather'],
	['🌧️', 'cloud with rain', 'rain weather'],
	['🌊', 'water wave', 'ocean sea'],
	['🌱', 'seedling', 'plant grow new'],
	['🎯', 'bullseye', 'target goal'],
	['🏆', 'trophy', 'win award'],
]
export const EMOJI_COLS = 7

export const HIDDEN_EMOJI: [string, string, string][] = [
	['▲', 'vercel', 'triangle deploy ship'],
]

const findsHidden = (query: string) => {
	const typed = query.trim().toLowerCase()
	return HIDDEN_EMOJI.filter(
		([, name, keywords]) =>
			typed.length >= 3 &&
			`${name} ${keywords}`.split(' ').some((word) => word.startsWith(typed)),
	)
}

export const rankEmoji = (query: string) => {
	if (!query.trim()) {
		return EMOJI
	}
	return [...findsHidden(query), ...EMOJI]
		.map((entry) => ({
			entry,
			score: Math.max(
				fuzzyScore(entry[1], query),
				fuzzyScore(entry[2], query) * 0.9,
			),
		}))
		.filter(({ score }) => score > 0)
		.sort((a, b) => b.score - a.score)
		.map(({ entry }) => entry)
}

const emojiPicker = definePrimitive({
	name: 'st-emoji',
	state: () => ({
		query: '',
		active: null as GridCell | null,
		hovered: null as number | null,
		focused: null as number | null,
		picked: '🎉' as string | null,
	}),
	api: (context) => {
		const { store } = context
		const results = () => rankEmoji(store.get().query)
		const grid = createGridFocus(context, {
			key: 'active',
			rows: () => Math.ceil(results().length / EMOJI_COLS),
			cols: () => EMOJI_COLS,
			pageSize: () => 3,
			disabled: (cell) => cell.row * EMOJI_COLS + cell.col >= results().length,
		})
		const api = {
			grid,
			search(query: string) {
				store.set({ query, active: null, hovered: null })
				const count = rankEmoji(query).length
				announce(count === 0 ? 'No emoji found' : `${count} emoji`)
			},
			pick(index: number) {
				const entry = results()[index]
				if (!entry) {
					return
				}
				store.set({ picked: entry[0] })
				announce(`Reacted with ${entry[1]}`)
			},
			setHovered: (index: number | null) => store.set({ hovered: index }),
			setFocused: (index: number | null) => store.set({ focused: index }),
			searchKeydown(event: KeyboardEvent) {
				if (!results().length) {
					return
				}
				if (event.key === 'ArrowDown') {
					event.preventDefault()
					grid.focus({ row: 0, col: 0 }, { reason: 'imperative', event })
				} else if (event.key === 'Enter') {
					event.preventDefault()
					api.pick(0)
				}
			},
			cellKeydown(event: KeyboardEvent) {
				const typing =
					event.key.length === 1 &&
					event.key !== ' ' &&
					!event.ctrlKey &&
					!event.metaKey &&
					!event.altKey
				if (typing) {
					return void context.element('search')?.focus()
				}
				if (event.key === 'ArrowUp' && grid.active()?.row === 0) {
					event.preventDefault()
					context.element('search')?.focus()
					return
				}
				grid.keydown(event)
			},
		}
		return api
	},
	slots: (slot) => ({
		root: slot<
			object,
			{ query: string; preview: number | null; picked: string | null }
		>({
			state: (state) => ({
				query: state.query,
				preview: state.hovered ?? state.focused,
				picked: state.picked,
			}),
		}),
		search: slot({
			attrs: (state) => ({
				type: 'search',
				value: state.query,
				autocomplete: 'off',
			}),
			on: {
				input: (event, { api }) =>
					api.search((event.target as HTMLInputElement).value),
				keydown: (event, { api }) => api.searchKeydown(event),
			},
		}),
		grid: slot({
			attrs: () => ({ role: 'grid' }),
			on: { pointerleave: (_event, { api }) => api.setHovered(null) },
		}),
		cell: slot<{ row: number; col: number }>({
			// Declaring `id` makes it the part's key, so each cell is its own part.
			props: { id: 'string', row: 'number', col: 'number' },
			attrs: (state, { props, api }) => ({
				type: 'button',
				role: 'gridcell',
				tabindex: api.grid.tabIndex(state, props),
				'data-active': api.grid.isActive(state, props) ? '' : undefined,
			}),
			press: ({ api, props }) => api.pick(props.row * EMOJI_COLS + props.col),
			on: {
				keydown: (event, { api }) => api.cellKeydown(event),
				pointerenter: (_event, { api, props }) =>
					api.setHovered(props.row * EMOJI_COLS + props.col),
				focus: (_event, { api, props }) =>
					api.setFocused(props.row * EMOJI_COLS + props.col),
				blur: (_event, { api }) => api.setFocused(null),
			},
			bind: (el, { api, props }) => api.grid.bind(el, props),
		}),
	}),
})

export const EmojiParts = createParts(emojiPicker, {
	root: 'div',
	search: 'input',
	grid: 'div',
	cell: 'button',
})
