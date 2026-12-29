import type { PendingCase } from '../pending-case'

import {
	Pagination,
	PaginationItem,
	PaginationLink,
	PaginationList,
} from '../../../src/components/pagination'
import { pendingCase } from '../pending-case'

/**
 * The probe's cases for this component
 * (stories/previews/pending-values-probe.tsx).
 */
export const cases: PendingCase[] = [
	pendingCase({
		name: 'pagination',
		resolved: 3,
		next: 1,
		editor: (p) => {
			const page = p.source()
			return (
				<div ref={p.mount}>
					<Pagination
						aria-label="Styled pagination"
						pageCount={3}
						page={page()}
					>
						<PaginationList>
							<PaginationItem>
								<PaginationLink page={1} />
							</PaginationItem>
							<PaginationItem>
								<PaginationLink page={2} />
							</PaginationItem>
							<PaginationItem>
								<PaginationLink page={3} />
							</PaginationItem>
						</PaginationList>
					</Pagination>
				</div>
			)
		},
	}),
]
