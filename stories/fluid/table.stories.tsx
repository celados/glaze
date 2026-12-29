import type { Meta } from 'storybook-solidjs-vite'

import { For } from 'solid-js'

import {
	Table,
	TableBody,
	TableCell,
	TableEmpty,
	TableHead,
	TableHeader,
	TableRow,
} from '../../src/components/table'
import {
	tableDocsColumns,
	tableDocsFrame,
	tableDocsRows,
} from '../../verification/fluid/docs-data/table'
import { fluidStory } from './fluid-story'
import { reviewStory } from './review-stage'

// Scenarios: the `fluid-table` case of the fluid fixture (stories/previews/fluid-fixture*.tsx).
const meta = { title: 'Fluid/Table' } satisfies Meta

export default meta

/** The FF Table docs page's one example section, "Basic" (app/docs/table). */
export const Basic = reviewStory(
	() => (
		<div style={{ width: `${tableDocsFrame.width}px` }}>
			<Table>
				<TableHeader>
					<TableRow>
						<For each={tableDocsColumns}>
							{(column) => <TableHead>{column}</TableHead>}
						</For>
					</TableRow>
				</TableHeader>
				<TableBody>
					<For each={tableDocsRows}>
						{(row, index) => (
							<TableRow index={index()}>
								<For each={row}>{(cell) => <TableCell>{cell}</TableCell>}</For>
							</TableRow>
						)}
					</For>
				</TableBody>
			</Table>
		</div>
	),
	{ case: 'docs-table', mode: 'default' },
)
/**
 * FF's TableEmpty: the message stands in for the rows and holds the height of
 * three of them.
 */
export const Empty = reviewStory(
	() => (
		<div style={{ width: `${tableDocsFrame.width}px` }}>
			<Table>
				<TableHeader>
					<TableRow>
						<For each={tableDocsColumns}>
							{(column) => <TableHead>{column}</TableHead>}
						</For>
					</TableRow>
				</TableHeader>
				<TableBody>
					<TableEmpty
						columns={tableDocsColumns.length}
						title="No invoices yet"
						description="Invoices appear here once a customer is billed."
					/>
				</TableBody>
			</Table>
		</div>
	),
	{ case: 'docs-table', mode: 'default' },
)
/** The fixture's five-row data. */
export const Fixture = fluidStory('fluid-table', 'default')
/** Glaze-only: the `size` prop pins the rows to the compact step. */
export const Pin = fluidStory('fluid-table', 'pin')
