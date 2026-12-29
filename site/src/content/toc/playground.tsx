import {
	ScrollArea,
	ScrollAreaContent,
	ScrollAreaScrollbar,
	ScrollAreaViewport,
} from '@celados/glaze/scroll-area'
import { text } from '@celados/glaze/stylex/text'
import { createHeadings, Toc } from '@celados/glaze/toc'
import { dynamic } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import type { Playground, PlaygroundValues } from '../types'

// FF's table of contents playground (lib/docs/playgrounds/table-of-contents.tsx):
// a document with its rail, the document typed where it is read. FF's is a
// Markdown editor where "# " makes a heading; here the article is editable
// text with its headings in place, so a heading renamed or deleted is a bar
// relabelled or removed on that keystroke (`createHeadings` watches the
// article). Side and how many heading levels the rail lists are the controls.

const SELECTOR = { 2: 'h1, h2', 3: 'h1, h2, h3' } as const

type Tag = 'h1' | 'h2' | 'h3' | 'p'

const BLOCKS: [tag: Tag, text: string][] = [
	['h1', 'Table of contents'],
	[
		'p',
		'1 bar per heading, in the margin of your page. Rest the pointer on the rail and the bars open into links.',
	],
	['h2', 'Why a rail'],
	[
		'p',
		'A list of links takes a column. A rail takes 16px, so your text keeps the page and its outline stays in sight.',
	],
	['h3', 'Where you are'],
	[
		'p',
		'The section you read has the darkest bar. It glides along as you scroll, and a fast scroll still lights every bar it passes.',
	],
	['h3', 'Where you go'],
	[
		'p',
		'The list opens around the row under your pointer, so what you point at is what you click. A click takes you there and folds the list away.',
	],
	['h2', 'How it moves'],
	[
		'p',
		'Every motion runs on the library’s springs: 3 speeds, picked by how far a thing travels.',
	],
	['h3', 'Opening'],
	[
		'p',
		'The list grows out of the rail as 1 piece, its text scaling with the card, while the bars fade on their own lines.',
	],
	['h3', 'Hover'],
	[
		'p',
		'1 highlight glides from row to row under your pointer, like in every list of Glaze.',
	],
	['h2', 'Long pages'],
	[
		'p',
		'With more headings than the view holds, the rail keeps to the view and fades at an edge with more past it.',
	],
	['h2', 'Your headings'],
	[
		'p',
		'createHeadings reads them off the page as you type. Rename this one and its bar follows on the same keystroke.',
	],
	['h2', 'Glaze'],
	[
		'p',
		'Components where every change moves in a way that explains it, after Fluid Functionalism. This one comes with the package and brings its springs along.',
	],
]

/**
 * FF's typeset spacing: space only above a block, 8px under a heading, 12px
 * between paragraphs, 24px above a section and 20px above a subsection.
 */
function space(tag: Tag, before: Tag | undefined) {
	if (!before) return 0
	if (before !== 'p') return 8
	return tag === 'p' ? 12 : tag === 'h3' ? 20 : 24
}

/** The blocks with the ids their headings link by: their place in the document. */
const DOCUMENT = (() => {
	let heading = 0
	return BLOCKS.map(([tag, body], i) => ({
		tag,
		body,
		space: space(tag, BLOCKS[i - 1]?.[0]),
		id: tag === 'p' ? undefined : `toc-${heading++}`,
	}))
})()

const s = stylex.create({
	frame: { position: 'relative', width: '100%', height: 420 },
	pane: { width: '100%', height: '100%' },
	article: {
		boxSizing: 'border-box',
		maxWidth: 448 + 2 * 96,
		marginInline: 'auto',
		paddingBlock: 40,
		paddingInline: { default: 64, '@media (min-width: 640px)': 96 },
		outline: 'none',
		cursor: 'text',
	},
	// An editing surface keeps the spaces typed into it and wraps where a line
	// fills (FF's ProseMirror: break-spaces, no pretty wrapping).
	block: (space: number) => ({
		marginTop: space,
		marginBottom: 0,
		whiteSpace: 'break-spaces',
		textWrap: 'wrap',
	}),
	left: {
		position: 'absolute',
		left: 24,
		top: '50%',
		transform: 'translateY(-50%)',
	},
	right: {
		position: 'absolute',
		right: 24,
		top: '50%',
		transform: 'translateY(-50%)',
	},
})

// FF's typeset: the title in display, a section in title, a subsection in
// subtitle at the heading weight, paragraphs in muted body.
const look = {
	h1: { role: 'display' },
	h2: { role: 'title' },
	h3: { role: 'subtitle', weight: 'semibold' },
	p: { role: 'body', tone: 'muted' },
} as const

function TocPlayground(props: { values: PlaygroundValues }) {
	const [article, setArticle] = createSignal<HTMLElement>()
	const levels = () => (props.values.levels === '2' ? 2 : 3)
	const items = createHeadings(article, { selector: () => SELECTOR[levels()] })
	const side = () => (props.values.side === 'right' ? 'right' : 'left')
	return (
		<div {...stylex.attrs(s.frame)}>
			<ScrollArea styles={s.pane}>
				<ScrollAreaViewport>
					<ScrollAreaContent>
						<article
							ref={setArticle}
							contenteditable="true"
							spellcheck="false"
							aria-label="Document"
							{...stylex.attrs(s.article)}
						>
							<For each={DOCUMENT}>
								{(block) => {
									const Block = dynamic(() => block.tag)
									return (
										<Block
											id={block.id}
											{...text(look[block.tag], s.block(block.space))}
										>
											{block.body}
										</Block>
									)
								}}
							</For>
						</article>
					</ScrollAreaContent>
				</ScrollAreaViewport>
				<ScrollAreaScrollbar />
			</ScrollArea>
			<Toc
				side={side()}
				items={items()}
				styles={side() === 'right' ? s.right : s.left}
			/>
		</div>
	)
}

function code(values: PlaygroundValues) {
	const right = values.side === 'right'
	const selector = SELECTOR[values.levels === '2' ? 2 : 3]
	return `import { createHeadings, Toc } from '@celados/glaze/toc'
import * as stylex from '@stylexjs/stylex'
import type { JSX } from '@solidjs/web'
import { createSignal } from 'solid-js'

const s = stylex.create({
	rail: { position: 'fixed', ${right ? 'right' : 'left'}: 24, top: '50%', transform: 'translateY(-50%)' },
})

export function Doc(props: { children: JSX.Element }) {
	const [article, setArticle] = createSignal<HTMLElement>()
	// Every listed heading with an id, kept in step as the document changes.
	const items = createHeadings(article, { selector: () => '${selector}' })
	return (
		<>
			{/* The rendered Markdown. Its headings need an id to link to. */}
			<article ref={setArticle}>{props.children}</article>
			<Toc${right ? ' side="right"' : ''} items={items()} styles={s.rail} />
		</>
	)
}`
}

export default {
	Component: TocPlayground,
	controls: [
		{
			key: 'side',
			label: 'Side',
			options: [
				{ value: 'left', label: 'Left' },
				{ value: 'right', label: 'Right' },
			],
		},
		{
			key: 'levels',
			label: 'Levels',
			options: [
				{ value: '2', label: 'h1 and h2' },
				{ value: '3', label: 'h1 to h3' },
			],
		},
	],
	initial: { side: 'left', levels: '3' },
	code,
	stage: { padding: 'none', height: 420, align: 'top' },
} satisfies Playground
