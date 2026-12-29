import {
	Pagination,
	PaginationEllipsis,
	PaginationItem,
	PaginationLink,
	PaginationList,
	PaginationNext,
	PaginationPrevious,
} from '@celados/glaze/pagination'
import { colors, size } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { createMemo, createSignal, For } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'center',
		gap: 16,
		width: '100%',
	},
	list: {
		margin: 0,
		padding: 0,
		listStyle: 'none',
		width: '100%',
		fontSize: size.text,
	},
	row: {
		paddingBlock: 6,
		borderBottomWidth: 1,
		borderBottomStyle: 'solid',
		borderBottomColor: colors.border,
	},
})

const projects = Array.from(
	{ length: 42 },
	(_, i) => `Project ${String(i + 1).padStart(2, '0')}`,
)
const pageSize = 5

export default function PaginationData() {
	const [page, setPage] = createSignal(1)
	// The app owns the data: it slices the page it shows.
	const rows = createMemo(() =>
		projects.slice((page() - 1) * pageSize, page() * pageSize),
	)
	return (
		<div {...stylex.attrs(s.column)}>
			<ul {...stylex.attrs(s.list)}>
				<For each={rows()}>
					{(name) => <li {...stylex.attrs(s.row)}>{name}</li>}
				</For>
			</ul>
			<Pagination
				total={projects.length}
				pageSize={pageSize}
				page={page()}
				onPageChange={setPage}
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
