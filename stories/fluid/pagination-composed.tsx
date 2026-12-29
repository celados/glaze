import {
	IconChevronLeft,
	IconChevronRight,
	IconMoreHorizontal,
} from '@celados/glaze/icons'
import { motion } from '@celados/glaze/motion'
import { attachFluidHover } from '@celados/glaze/motion/fluid-hover'
import { toSolid } from '@celados/glaze/stylex/compose'
import { paginationStyle } from '@celados/glaze/stylex/pagination'
import * as stylex from '@stylexjs/stylex'
import {
	Pagination,
	PaginationEllipsis,
	PaginationItem,
	PaginationLink,
	PaginationList,
	PaginationNext,
	PaginationPrevious,
} from '@ui-sdk/solid/pagination'
import { For } from 'solid-js'

import { Pager } from './pagination-cases'

// "Composed from the layers": a pager built the way an app builds its own,
// from the public layers only (docs/ui-sdk-migration/utilisation-layer.md):
// UI SDK's parts (`primitives/pagination`) and the look (`stylex/pagination`,
// whose steps are ghost Buttons), imported through the package subpaths. The
// current, hover and focus states are CSS, so no motion module is needed. The
// pre-bound `Pagination` sits beside it; tests/storybook/pagination.spec.ts
// checks that both behave alike (the landmark, the pages, the current page,
// the steps at the ends, the keys).

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 24 },
})

function ComposedPager(props: { name: string }) {
	const p = paginationStyle()
	return (
		<Pagination
			{...p.root()}
			aria-label={props.name}
			pageCount={10}
			defaultPage={1}
		>
			<PaginationList
				{...p.list()}
				ref={motion((element: HTMLElement) =>
					attachFluidHover(element, {
						rows: '[data-slot="pagination-link"]',
						axis: 'x',
						highlight: p.highlight(),
					}),
				)}
			>
				{(state) => (
					<>
						<PaginationItem {...p.item()}>
							<PaginationPrevious
								{...p.stepBefore()}
								aria-label="Previous page"
							>
								<IconChevronLeft strokeWidth={1.5} {...p.stepGlyph()} />
							</PaginationPrevious>
						</PaginationItem>
						<For each={state.items}>
							{(item) => {
								const value = item
								return (
									<PaginationItem {...p.item()}>
										{typeof value === 'number' ? (
											<PaginationLink {...p.link()} page={value}>
												<span
													aria-hidden="true"
													data-label={String(value)}
													{...p.linkReserve()}
												/>
												<span {...p.linkText()}>{value}</span>
											</PaginationLink>
										) : (
											<PaginationEllipsis {...p.ellipsis()}>
												<IconMoreHorizontal size={16} strokeWidth={1.5} />
											</PaginationEllipsis>
										)}
									</PaginationItem>
								)
							}}
						</For>
						<PaginationItem {...p.item()}>
							<PaginationNext {...p.stepAfter()} aria-label="Next page">
								<IconChevronRight strokeWidth={1.5} {...p.stepGlyph()} />
							</PaginationNext>
						</PaginationItem>
					</>
				)}
			</PaginationList>
		</Pagination>
	)
}

export function PaginationComposed() {
	return (
		<div {...toSolid(stylex.props(s.column))}>
			<ComposedPager name="Composed" />
			<Pager aria-label="Pre-bound" pageCount={10} defaultPage={1} />
		</div>
	)
}
