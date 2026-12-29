import { Listbox } from '@celados/glaze/listbox'
import {
	Pagination,
	PaginationEllipsis,
	PaginationItem,
	PaginationLink,
	PaginationList,
	PaginationNext,
	PaginationPrevious,
} from '@celados/glaze/pagination'
import { listboxStyle } from '@celados/glaze/stylex/listbox'
import * as stylex from '@stylexjs/stylex'
import { ListboxItem, ListboxItemIndicator } from '@ui-sdk/solid/listbox'
import { createSignal, For } from 'solid-js'

import { text } from './shared'

const episodeTitles = [
	'The last bookshop in Tromsø',
	'Ghostwriters, unmasked',
	'Why paperbacks won',
	'Marginalia of famous readers',
	'A year of reading slowly',
	'The translator’s choice',
	'Libraries after midnight',
	'Fan fiction goes to court',
	'Serial novels, again',
	'The hardest first line',
	'Audiobooks and the ear',
	'Banned in three countries',
	'The editor’s red pen',
	'Reading on the night train',
	'Poetry that sells',
	'Inside a printing plant',
	'Short stories, long tails',
	'The cover redesign wars',
	'Letters to dead authors',
	'Bestseller lists, decoded',
	'The secondhand economy',
	'Bookbinding by hand',
	'Unfinished novels',
	'The reader’s diary',
]
const episodes = episodeTitles.map((title, index) => ({
	id: `ep-${24 - index}`,
	number: 24 - index,
	title,
	length: 28 + ((index * 11) % 30),
}))
const EPISODES_PER_PAGE = 3

const s = stylex.create({
	backlog: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 10,
		width: '100%',
		minWidth: 0,
	},
	head: {
		display: 'flex',
		alignItems: 'baseline',
		justifyContent: 'space-between',
		alignSelf: 'stretch',
		paddingInline: 4,
	},
	list: { alignSelf: 'stretch' },
	row: {
		display: 'grid',
		gridTemplateColumns: '18px minmax(0, 1fr) auto 18px',
		alignItems: 'center',
		gap: 8,
	},
	number: { textAlign: 'end' },
})

/** Selection holds across every page. */
export default function Backlog() {
	const look = listboxStyle()
	const [page, setPage] = createSignal(1)
	const [picked, setPicked] = createSignal(['ep-24', 'ep-22', 'ep-17'])
	const onPage = () =>
		episodes.slice((page() - 1) * EPISODES_PER_PAGE, page() * EPISODES_PER_PAGE)
	const pageIds = () => onPage().map((episode) => episode.id)
	return (
		<div {...stylex.props(s.backlog)}>
			<div {...stylex.props(s.head)}>
				<span {...stylex.props(text.label)}>The Margin Notes</span>
				<span {...stylex.props(text.mono)} aria-live="polite">
					{picked().length} selected
				</span>
			</div>
			<Listbox<string, true>
				multiple
				aria-label="Episodes to download"
				value={picked().filter((id) => pageIds().includes(id))}
				onValueChange={(value) => {
					const ids = pageIds()
					setPicked((list) => [
						...list.filter((id) => !ids.includes(id)),
						...value,
					])
				}}
				styles={s.list}
			>
				<For each={onPage()}>
					{(episode) => (
						<ListboxItem
							value={episode.id}
							label={episode.title}
							{...look.item(s.row)}
						>
							<span {...stylex.props(text.mono, s.number)}>
								{episode.number}
							</span>
							<span {...look.itemText(text.ellipsis)}>{episode.title}</span>
							<span {...stylex.props(text.mono)}>{episode.length}m</span>
							<ListboxItemIndicator keepMounted {...look.itemIndicator()}>
								<svg
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="2"
									stroke-linecap="round"
									stroke-linejoin="round"
									aria-hidden="true"
									{...look.check()}
								>
									<path
										d="M4 12L9 17L20 6"
										pathLength="1"
										{...look.checkPath()}
									/>
								</svg>
							</ListboxItemIndicator>
						</ListboxItem>
					)}
				</For>
			</Listbox>
			<Pagination
				aria-label="Episode pages"
				pageCount={episodes.length / EPISODES_PER_PAGE}
				page={page()}
				onPageChange={setPage}
				siblings={0}
				boundaries={1}
				size="compact"
			>
				<PaginationList>
					{(state) => (
						<>
							<PaginationItem>
								<PaginationPrevious />
							</PaginationItem>
							<For each={state.items}>
								{(item) => (
									<PaginationItem>
										{typeof item === 'number' ? (
											<PaginationLink page={item} />
										) : (
											<PaginationEllipsis />
										)}
									</PaginationItem>
								)}
							</For>
							<PaginationItem>
								<PaginationNext />
							</PaginationItem>
						</>
					)}
				</PaginationList>
			</Pagination>
		</div>
	)
}
