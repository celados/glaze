import {
	Pagination,
	PaginationEllipsis,
	PaginationItem,
	PaginationLink,
	PaginationList,
	PaginationNext,
	PaginationPrevious,
} from '@celados/glaze/pagination'
import { For } from 'solid-js'

export default function PaginationLinks() {
	// The current page comes from the URL in an app; fixed here.
	return (
		<Pagination pageCount={10} page={3} getHref={(page) => `?page=${page}`}>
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
