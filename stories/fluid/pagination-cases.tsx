import type { JSX } from '@solidjs/web'

import * as stylex from '@stylexjs/stylex'
import { createSignal, For, omit, onSettled } from 'solid-js'

import { Field, FieldControl, FieldLabel } from '../../src/components/field'
import {
	createPaginationController,
	Pagination,
	PaginationEllipsis,
	PaginationFirst,
	PaginationItem,
	PaginationLast,
	PaginationLink,
	PaginationList,
	PaginationNext,
	PaginationPageText,
	PaginationPrevious,
	type PaginationProps,
	type PaginationRangeItem,
} from '../../src/components/pagination'
import {
	Table,
	TableBody,
	TableCell,
	TableEmpty,
	TableHead,
	TableHeader,
	TableRow,
} from '../../src/components/table'
import { button } from '../../src/stylex/button'
import { foundationPreviewStyles as f } from '../previews/foundations.stylex'
import { Readout } from './input-story'

// Pagination stories' scenes, composed as UI SDK's docs compose them
// (`node_modules/@ui-sdk/solid/docs/components/pagination.md`): the list's
// children are a function of its state, whose `items` are pages (numbers) and
// gaps (strings). Entries are keyed by the item itself, so a page keeps its
// element as the range moves.

const s = stylex.create({
	column: { display: 'flex', flexDirection: 'column', gap: 16, width: 560 },
	stack: { display: 'flex', flexDirection: 'column', gap: 12 },
})

/** The range's pages and gaps, one entry each. */
export function PageRange(props: {
	items: readonly PaginationRangeItem[]
	render?: (page: number) => JSX.Element
}) {
	return (
		<For each={props.items}>
			{(item) => {
				// Keyed by the item, so its kind and page never change.
				const value = item
				return (
					<PaginationItem>
						{typeof value === 'number' ? (
							(props.render?.(value) ?? <PaginationLink page={value} />)
						) : (
							<PaginationEllipsis />
						)}
					</PaginationItem>
				)
			}}
		</For>
	)
}

type Steps = 'prev-next' | 'all'

/** Previous, the range, Next (and First and Last with `steps="all"`). */
export function Pager(
	props: Omit<PaginationProps, 'children'> & {
		steps?: Steps
		labels?: boolean
	},
) {
	const rest = omit(props, 'steps', 'labels')
	return (
		<Pagination {...rest}>
			<PaginationList>
				{(state) => (
					<>
						{props.steps === 'all' && (
							<PaginationItem>
								<PaginationFirst />
							</PaginationItem>
						)}
						<PaginationItem>
							<PaginationPrevious
								label={props.labels ? 'Previous' : undefined}
							/>
						</PaginationItem>
						<PageRange items={state.items} />
						<PaginationItem>
							<PaginationNext label={props.labels ? 'Next' : undefined} />
						</PaginationItem>
						{props.steps === 'all' && (
							<PaginationItem>
								<PaginationLast />
							</PaginationItem>
						)}
					</>
				)}
			</PaginationList>
		</Pagination>
	)
}

/** A compact pager: the page as text between the steps. */
export function CompactPager() {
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

const rows = Array.from({ length: 96 }, (_, i) => ({
	id: `item-${i + 1}`,
	name: `Project ${String(i + 1).padStart(2, '0')}`,
	owner: ['Alex', 'Sam', 'Jordan'][i % 3]!,
	status: i % 3 === 0 ? 'In review' : 'Active',
}))

/**
 * Controlled pagination over a table slice. The application owns the data:
 * changing the page size or the results constrains the page it passes back. The
 * selects are native, named by an outside `<label for>` (Glaze's Field is being
 * rebuilt).
 */
export function PaginationTable() {
	const [page, setPage] = createSignal(1)
	const [pageSize, setPageSize] = createSignal(5)
	const [count, setCount] = createSignal(96)
	const [changes, setChanges] = createSignal(0)
	const constrain = (total: number, size: number) => {
		// Dataset constraints belong to the controlled consumer, including zero-result page 1.
		const next = Math.min(page(), Math.max(1, Math.ceil(total / size)))
		if (next !== page()) setPage(next)
	}
	return (
		<div {...stylex.attrs(s.column)}>
			<div {...stylex.attrs(f.columns)}>
				<Field>
					<FieldLabel>Rows per page</FieldLabel>
					<FieldControl
						render={(props) => <select {...props} />}
						value={String(pageSize())}
						onChange={(e) => {
							const n = Number(e.currentTarget.value)
							constrain(count(), n)
							setPageSize(n)
						}}
					>
						<option value="5">5 rows</option>
						<option value="10">10 rows</option>
						<option value="25">25 rows</option>
					</FieldControl>
				</Field>
				<Field>
					<FieldLabel>Results</FieldLabel>
					<FieldControl
						render={(props) => <select {...props} />}
						value={String(count())}
						onChange={(e) => {
							const n = Number(e.currentTarget.value)
							constrain(n, pageSize())
							setCount(n)
						}}
					>
						<option value="96">All projects</option>
						<option value="3">3 matching projects</option>
						<option value="0">No matching projects</option>
					</FieldControl>
				</Field>
			</div>
			<Table aria-label="Projects">
				<TableHeader>
					<TableRow>
						<TableHead>Project</TableHead>
						<TableHead>Owner</TableHead>
						<TableHead>Status</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					<For
						each={rows.slice(
							(page() - 1) * pageSize(),
							Math.min(page() * pageSize(), count()),
						)}
						fallback={
							<TableEmpty columns={3} title="No projects match your filters." />
						}
					>
						{(row, index) => (
							<TableRow index={index()}>
								<TableCell>{row.name}</TableCell>
								<TableCell>{row.owner}</TableCell>
								<TableCell>{row.status}</TableCell>
							</TableRow>
						)}
					</For>
				</TableBody>
			</Table>
			<Pager
				steps="all"
				total={count()}
				pageSize={pageSize()}
				page={page()}
				onPageChange={(next) => {
					setPage(next)
					setChanges(changes() + 1)
				}}
				siblings={0}
			/>
			<output aria-label="Page status" {...stylex.attrs(f.result)}>
				Page {page()} of {Math.max(1, Math.ceil(count() / pageSize()))} ·{' '}
				{count()} projects
			</output>
			<Readout name="changes">{changes()}</Readout>
		</div>
	)
}

/**
 * Paging from anywhere (was `Pagination.RootProvider`): a controller pages it
 * without controlling it; `onPageChange` mirrors the page.
 */
export function PaginationControlled() {
	const pagination = createPaginationController()
	const [page, setPage] = createSignal(1)
	return (
		<>
			<button
				type="button"
				{...button({ variant: 'secondary' })}
				onClick={() => pagination.setPage(7)}
			>
				Go to page 7
			</button>
			<Pager
				pageCount={10}
				controller={pagination}
				onPageChange={(next) => setPage(next)}
			/>
			<Readout name="pagination">{page()}</Readout>
		</>
	)
}

const routePage = () => Number(/^#\/page\/(\d+)$/.exec(location.hash)?.[1] ?? 1)

/** The page the hash names; updates on `hashchange`. */
function useRoutePage() {
	const [page, setPage] = createSignal(1)
	onSettled(() => {
		setPage(routePage())
		const sync = () => setPage(routePage())
		window.addEventListener('hashchange', sync)
		return () => window.removeEventListener('hashchange', sync)
	})
	return page
}

/**
 * A router's `Link`, as the story's router: it takes only an uncancelled,
 * unmodified primary click (no document load); Cmd/Ctrl/Shift/Alt-click and the
 * other buttons stay the browser's (a new tab or window).
 */
function RouterLink(props: JSX.AnchorHTMLAttributes<HTMLAnchorElement>) {
	return (
		<a
			{...props}
			onClick={(event) => {
				const own = props.onClick
				if (typeof own === 'function') own(event)
				if (
					event.defaultPrevented ||
					event.button !== 0 ||
					event.metaKey ||
					event.ctrlKey ||
					event.shiftKey ||
					event.altKey
				)
					return
				event.preventDefault()
				history.pushState(null, '', event.currentTarget.getAttribute('href'))
				window.dispatchEvent(new HashChangeEvent('hashchange'))
			}}
		/>
	)
}

/**
 * Pages as links (UI SDK "Links", "Router Links"): `getHref` maps a page to a
 * URL and the route controls the page. With `router`, each link renders the
 * story's router link through `render`.
 */
export function PaginationLinks(props: {
	router?: boolean
	disabled?: boolean
}) {
	const page = useRoutePage()
	const href = (n: number) => `#/page/${n}`
	const link = (render: boolean) =>
		render
			? (p: JSX.AnchorHTMLAttributes<HTMLAnchorElement>) => (
					<RouterLink {...p} />
				)
			: undefined
	return (
		<div {...stylex.attrs(s.stack)}>
			<Pagination
				pageCount={10}
				page={page()}
				getHref={href}
				disabled={props.disabled}
			>
				<PaginationList>
					{(state) => (
						<>
							<PaginationItem>
								<PaginationPrevious
									data-testid="previous-at-end"
									render={link(props.router === true)}
								/>
							</PaginationItem>
							<PageRange
								items={state.items}
								render={(n) => (
									<PaginationLink
										page={n}
										render={link(props.router === true)}
									/>
								)}
							/>
							<PaginationItem>
								<PaginationNext render={link(props.router === true)} />
							</PaginationItem>
						</>
					)}
				</PaginationList>
			</Pagination>
			<Readout name="route">{page()}</Readout>
		</div>
	)
}

/**
 * Every accessible name localised (was Ark's `translations`): the landmark,
 * each page and each step take their own `aria-label`.
 */
export function PaginationLocalized() {
	return (
		<Pagination pageCount={10} defaultPage={4} aria-label="Paginación">
			<PaginationList>
				{(state) => (
					<>
						<PaginationItem>
							<PaginationFirst aria-label="Primera página" />
						</PaginationItem>
						<PaginationItem>
							<PaginationPrevious aria-label="Página anterior" />
						</PaginationItem>
						<PageRange
							items={state.items}
							render={(n) => (
								<PaginationLink page={n} aria-label={`Página ${n}`} />
							)}
						/>
						<PaginationItem>
							<PaginationNext aria-label="Página siguiente" />
						</PaginationItem>
						<PaginationItem>
							<PaginationLast aria-label="Última página" />
						</PaginationItem>
					</>
				)}
			</PaginationList>
		</Pagination>
	)
}

/** Right to left: the steps' glyphs point the way the line reads. */
export function PaginationRtl() {
	return (
		<div dir="rtl">
			<Pager pageCount={10} defaultPage={4} steps="all" />
		</div>
	)
}

/** Native attributes and handlers land on each part's element. */
export function PaginationNativeProps() {
	const [keys, setKeys] = createSignal('none')
	return (
		<div {...stylex.attrs(s.stack)}>
			<Pagination
				pageCount={5}
				aria-label="Results pages"
				id="results-pages"
				data-probe="root"
				style={{ 'margin-inline-start': '4px' }}
			>
				<PaginationList data-probe="list">
					{(state) => (
						<>
							<PaginationItem data-probe="item">
								<PaginationPrevious
									data-probe="previous"
									aria-label="Earlier results"
								/>
							</PaginationItem>
							<PageRange
								items={state.items}
								render={(n) => (
									<PaginationLink
										page={n}
										data-probe={`link-${n}`}
										onKeyDown={(e) => setKeys(`${n}:${e.key}`)}
									/>
								)}
							/>
							<PaginationItem>
								<PaginationNext data-probe="next" title="Later results" />
							</PaginationItem>
						</>
					)}
				</PaginationList>
			</Pagination>
			<Readout name="keys">{keys()}</Readout>
		</div>
	)
}
