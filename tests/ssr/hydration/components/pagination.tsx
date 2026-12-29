import { createSignal, For } from 'solid-js'

import {
	Pagination,
	PaginationEllipsis,
	PaginationItem,
	PaginationLink,
	PaginationList,
	PaginationNext,
	PaginationPrevious,
} from '../../../../src/components/pagination'

export const claim =
	'[data-slot="pagination"], [data-slot="pagination-link"], [data-slot="pagination-next"]'

function Pager(props: {
	label: string
	page?: number
	onPageChange?: (page: number) => void
	getHref?: (page: number) => string
	defaultPage?: number
}) {
	return (
		<Pagination
			aria-label={props.label}
			pageCount={10}
			page={props.page}
			defaultPage={props.defaultPage}
			onPageChange={props.onPageChange}
			getHref={props.getHref}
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
	)
}

export function Fixture() {
	const [page, setPage] = createSignal(4)
	return (
		<>
			<Pager label="Uncontrolled pages" />
			<Pager label="Controlled pages" page={page()} onPageChange={setPage} />
			<Pager
				label="Linked pages"
				defaultPage={10}
				getHref={(n) => `/?page=${n}`}
			/>
		</>
	)
}
