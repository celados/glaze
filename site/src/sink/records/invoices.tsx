// Ported from vercel-labs/ui apps/docs/app/sink/tiles/records.tsx (@ui-sdk/solid@0.1.0-beta.24,
// Apache-2.0): the React shell rewritten on Glaze's Pagination.
import {
	Pagination,
	PaginationEllipsis,
	PaginationItem,
	PaginationLink,
	PaginationList,
	PaginationNext,
	PaginationPrevious,
} from '@celados/glaze/pagination'
import {
	colors,
	font,
	motion,
	shape,
	typography,
} from '@celados/glaze/tokens.stylex'
import { danger, warning } from '@celados/glaze/tokens/status.stylex'
import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

const INVOICES = 1269
const PER_PAGE = 6
const PAGE_COUNT = Math.ceil(INVOICES / PER_PAGE)

const customers = [
	'Northwind',
	'Acme Corp',
	'Globex',
	'Initech',
	'Umbrella',
	'Hooli',
	'Stark & Co',
	'Wayne Ent.',
	'Soylent',
	'Tyrell',
	'Cyberdyne',
]

const invoiceStatuses = ['Paid', 'Paid', 'Paid', 'Due', 'Overdue'] as const

function invoicesOn(page: number) {
	const first = (page - 1) * PER_PAGE
	return Array.from(
		{ length: Math.min(PER_PAGE, INVOICES - first) },
		(_, offset) => {
			const index = first + offset
			return {
				number: `INV-${String(24180 - index).padStart(5, '0')}`,
				customer: customers[(index * 7) % customers.length]!,
				amount: 120 + ((index * 937) % 4800),
				status: invoiceStatuses[(index * 3 + page) % invoiceStatuses.length]!,
			}
		},
	)
}

const currency = new Intl.NumberFormat('en-US', {
	style: 'currency',
	currency: 'USD',
	maximumFractionDigits: 0,
})

const rise = stylex.keyframes({
	from: { opacity: 0, translate: '0 4px' },
})

const s = stylex.create({
	root: {
		display: 'flex',
		flexDirection: 'column',
		gap: 10,
		alignSelf: 'stretch',
		width: '100%',
		minWidth: 0,
	},
	head: {
		display: 'flex',
		alignItems: 'baseline',
		justifyContent: 'space-between',
		gap: 8,
	},
	title: {
		fontSize: typography.fontSize6,
		fontVariationSettings: font.semibold,
	},
	count: {
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		fontVariantNumeric: 'tabular-nums',
		color: colors.mutedForeground,
	},
	list: {
		display: 'flex',
		flexDirection: 'column',
		margin: 0,
		padding: 4,
		listStyle: 'none',
		borderRadius: shape.container,
		backgroundColor: colors.card,
		boxShadow: `0 0 0 1px ${colors.border}`,
	},
	row: {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		gap: 10,
		paddingBlock: 13,
		paddingInline: 12,
		animationName: rise,
		animationDuration: motion.slowDuration,
		animationTimingFunction: 'ease-out',
		animationFillMode: 'both',
	},
	ruled: {
		borderTopWidth: 1,
		borderTopStyle: 'solid',
		borderTopColor: colors.border,
	},
	delay: (ms: number) => ({ animationDelay: `${ms}ms` }),
	who: {
		display: 'flex',
		flexDirection: 'column',
		gap: 1,
		minWidth: 0,
		lineHeight: 1.3,
	},
	right: {
		display: 'flex',
		flexDirection: 'column',
		alignItems: 'flex-end',
		gap: 1,
		lineHeight: 1.3,
	},
	customer: {
		overflow: 'hidden',
		fontSize: typography.fontSize4,
		fontVariationSettings: font.semibold,
		textOverflow: 'ellipsis',
		whiteSpace: 'nowrap',
	},
	number: {
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		fontVariantNumeric: 'tabular-nums',
		color: colors.mutedForeground,
	},
	amount: {
		fontFamily: font.mono,
		fontSize: typography.fontSize3,
		fontVariantNumeric: 'tabular-nums',
	},
	status: {
		fontSize: typography.fontSize2,
		fontVariationSettings: font.semibold,
		color: colors.mutedForeground,
	},
	due: { color: warning.text },
	overdue: { color: danger.text },
	page: {
		marginTop: 'auto',
		marginBottom: 0,
		textAlign: 'center',
		fontFamily: font.mono,
		fontSize: typography.fontSize2,
		fontVariantNumeric: 'tabular-nums',
		color: colors.mutedForeground,
	},
	pages: { display: 'flex', justifyContent: 'center' },
})

/** A pager whose list keeps its length: one sibling each side, first and last always shown. */
export default function Invoices() {
	const [page, setPage] = createSignal(4)
	const first = () => (page() - 1) * PER_PAGE + 1

	return (
		<div {...stylex.attrs(s.root)}>
			<div {...stylex.attrs(s.head)}>
				<span {...stylex.attrs(s.title)}>Invoices</span>
				<span {...stylex.attrs(s.count)}>
					{first()}–{Math.min(first() + PER_PAGE - 1, INVOICES)} of{' '}
					{INVOICES.toLocaleString('en-US')}
				</span>
			</div>
			<For each={[page()]}>
				{(current) => (
					<ul
						{...stylex.attrs(s.list)}
						aria-label={`Invoices, page ${current}`}
					>
						<For each={invoicesOn(current)}>
							{(invoice, index) => (
								<li
									{...stylex.attrs(
										s.row,
										index() > 0 && s.ruled,
										s.delay(index() * 20),
									)}
								>
									<span {...stylex.attrs(s.who)}>
										<span {...stylex.attrs(s.customer)}>
											{invoice.customer}
										</span>
										<span {...stylex.attrs(s.number)}>{invoice.number}</span>
									</span>
									<span {...stylex.attrs(s.right)}>
										<span {...stylex.attrs(s.amount)}>
											{currency.format(invoice.amount)}
										</span>
										<span
											{...stylex.attrs(
												s.status,
												invoice.status === 'Due' && s.due,
												invoice.status === 'Overdue' && s.overdue,
											)}
										>
											{invoice.status}
										</span>
									</span>
								</li>
							)}
						</For>
					</ul>
				)}
			</For>
			<p {...stylex.attrs(s.page)} aria-hidden="true">
				Page {page()} of {PAGE_COUNT}
			</p>
			<Pagination
				aria-label="Invoice pages"
				pageCount={PAGE_COUNT}
				page={page()}
				onPageChange={setPage}
				siblings={0}
				size="compact"
				styles={s.pages}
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
