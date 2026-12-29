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

export default function PaginationBasic() {
	return (
		<Pagination pageCount={10} defaultPage={4}>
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
