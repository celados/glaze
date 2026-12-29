import { colors, font, shape, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { keepFocus } from '@ui-sdk/core'
import { createSignal, createUniqueId, For } from 'solid-js'

import { Hint, Kbd } from './shared'

const WORDS = [
	{ word: 'Obrigado', language: 'Portuguese' },
	{ word: 'Kiitos', language: 'Finnish' },
	{ word: 'Gracias', language: 'Spanish' },
	{ word: 'Grazie', language: 'Italian' },
	{ word: 'Takk', language: 'Norwegian' },
]

const canHover = '@media (hover: hover) and (pointer: fine)'

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		width: '100%',
		maxWidth: 250,
	},
	cols: {
		display: 'grid',
		gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
		gap: 8,
	},
	col: {
		paddingBlock: 8,
		paddingInline: 6,
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	title: {
		display: 'flex',
		justifyContent: 'space-between',
		margin: 0,
		paddingBlock: '0 4px',
		paddingInline: 6,
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	count: { fontFamily: font.mono },
	list: {
		display: 'flex',
		flexDirection: 'column',
		gap: 2,
		minHeight: 138,
		maxHeight: 138,
		margin: 0,
		padding: 0,
		overflowY: 'auto',
		listStyle: 'none',
		scrollbarWidth: 'none',
	},
	word: {
		display: 'flex',
		flexDirection: 'column',
		width: '100%',
		paddingBlock: 2,
		paddingInline: 6,
		borderWidth: 0,
		borderRadius: shape.button,
		backgroundColor: {
			default: 'transparent',
			':hover': { default: null, [canHover]: colors.hover },
		},
		color: colors.cardForeground,
		fontFamily: font.sans,
		lineHeight: 1.3,
		textAlign: 'start',
		cursor: 'pointer',
		outlineStyle: 'solid',
		outlineWidth: { default: 0, ':focus-visible': 2 },
		outlineColor: colors.cardForeground,
		outlineOffset: -2,
	},
	text: {
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
	},
	language: { fontSize: typography.fontSize2, color: colors.mutedForeground },
})

/** A word moves to the other list and focus follows it there. */
export default function Words() {
	const [known, setKnown] = createSignal<string[]>(['Gracias', 'Grazie'])
	const base = createUniqueId()
	const idOf = (word: string) => `${base}-${word}`

	function move(word: string) {
		setKnown((list) =>
			list.includes(word)
				? list.filter((item) => item !== word)
				: [...list, word],
		)
		keepFocus(() => document.getElementById(idOf(word)) ?? undefined)
	}

	function Column(props: { title: string; items: typeof WORDS }) {
		return (
			<section aria-label={props.title} {...stylex.props(s.col)}>
				<p {...stylex.props(s.title)}>
					{props.title}{' '}
					<span {...stylex.props(s.count)}>{props.items.length}</span>
				</p>
				<ul {...stylex.props(s.list)}>
					<For each={props.items}>
						{(item) => (
							<li>
								<button
									type="button"
									id={idOf(item.word)}
									lang=""
									onClick={() => move(item.word)}
									{...stylex.props(s.word)}
								>
									<span {...stylex.props(s.text)}>{item.word}</span>
									<small {...stylex.props(s.language)}>{item.language}</small>
								</button>
							</li>
						)}
					</For>
				</ul>
			</section>
		)
	}

	return (
		<div {...stylex.props(s.root)}>
			<div {...stylex.props(s.cols)}>
				<Column
					title="Learning"
					items={WORDS.filter(({ word }) => !known().includes(word))}
				/>
				<Column
					title="Known"
					items={WORDS.filter(({ word }) => known().includes(word))}
				/>
			</div>
			<Hint>
				<Kbd>Enter</Kbd> moves a word, focus follows
			</Hint>
		</div>
	)
}
