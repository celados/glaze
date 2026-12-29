import {
	Pagination,
	PaginationItem,
	PaginationList,
	PaginationNext,
	PaginationPageText,
	PaginationPrevious,
} from '@celados/glaze/pagination'

export default function PaginationCompact() {
	return (
		<Pagination total={240} pageSize={20} defaultPage={3}>
			<PaginationList>
				{(state) => (
					<>
						<PaginationItem>
							<PaginationPrevious />
						</PaginationItem>
						<PaginationPageText>
							Page {state.page} of {state.pageCount}
						</PaginationPageText>
						<PaginationItem>
							<PaginationNext />
						</PaginationItem>
					</>
				)}
			</PaginationList>
		</Pagination>
	)
}
