import {
	Pagination,
	PaginationEllipsis,
	PaginationFirst,
	PaginationItem,
	PaginationLast,
	PaginationLink,
	PaginationList,
	PaginationNext,
	PaginationPrevious,
} from '@celados/glaze/pagination'
import { For } from 'solid-js'

export default function PaginationSteps() {
	return (
		<Pagination pageCount={20} defaultPage={10}>
			<PaginationList>
				{(state) => (
					<>
						<PaginationItem>
							<PaginationFirst />
						</PaginationItem>
						<PaginationItem>
							<PaginationPrevious label="Previous" />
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
							<PaginationNext label="Next" />
						</PaginationItem>
						<PaginationItem>
							<PaginationLast />
						</PaginationItem>
					</>
				)}
			</PaginationList>
		</Pagination>
	)
}
