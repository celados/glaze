import * as stylex from '@stylexjs/stylex'
import { createSignal, For } from 'solid-js'

import type { StyleArg } from '../../src/stylex/compose'

import { motion } from '../../src/components/motion'
import {
	attachFluidHover,
	type FluidHoverOptions,
} from '../../src/motion/fluid/fluid-hover'
import { colors, font, shape, spacing } from '../../src/styles/tokens.stylex'
import {
	fluidHoverHighlight,
	fluidHoverIndex,
	fluidHoverItem,
	fluidHoverList,
} from '../../src/stylex/fluid-hover'
import { table } from '../../src/stylex/table'
import { text } from '../../src/stylex/text'

/**
 * The list's `ref`: `attachFluidHover` with the highlight's look, composed with
 * `highlightStyles`.
 */
const fluidHover = (
	options: Omit<FluidHoverOptions, 'highlight'> & {
		highlightStyles?: StyleArg
	} = {},
) =>
	motion((element: HTMLElement) => {
		const { highlightStyles, ...rest } = options
		return attachFluidHover(element, {
			...rest,
			highlight: fluidHoverHighlight(highlightStyles),
		})
	})

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 24,
		width: 'min(100%, 480px)',
	},
	list: { display: 'flex', flexDirection: 'column', gap: 6 },
	// Gaps wider than the rows' own padding: a click there goes to the lit row.
	wide: { gap: 14 },
	strip: { display: 'flex', flexDirection: 'row', gap: 14 },
	grid: {
		display: 'grid',
		gridTemplateColumns: 'repeat(3, 96px)',
		gap: 14,
	},
	row: {
		display: 'flex',
		alignItems: 'center',
		boxSizing: 'border-box',
		width: '100%',
		minHeight: 36,
		paddingInline: spacing.space3,
		paddingBlock: 0,
		borderStyle: 'none',
		borderRadius: shape.item,
		backgroundColor: 'transparent',
		color: colors.foreground,
		fontFamily: font.sans,
		fontSize: 14,
		textAlign: 'left',
		cursor: 'default',
	},
	cell: { justifyContent: 'center', width: 96 },
	disabled: { opacity: 0.5, cursor: 'not-allowed' },
	square: { borderRadius: 0 },
})

const mailboxes = ['Inbox', 'Drafts', 'Sent', 'Archive', 'Trash']

/**
 * An app-owned list: native buttons in a flex column. `fluidHover()` gives the
 * list its one gliding highlight; each row registers with
 * `fluidHoverItem(index)`. Only the row under the pointer lights: a gap puts
 * the highlight out and a click there lands nowhere. With `nearest`, the row
 * nearest the pointer lights and a click in a gap goes to it.
 */
export function FluidHoverList(props: {
	gap?: 'narrow' | 'wide'
	nearest?: boolean
}) {
	const [picked, setPicked] = createSignal('none')
	return (
		<div {...stylex.props(s.column)}>
			<div
				data-testid="fluid-hover-list"
				ref={fluidHover({ axis: 'y', nearest: props.nearest })}
				{...fluidHoverList(s.list, props.gap === 'wide' && s.wide)}
			>
				<For each={mailboxes}>
					{(label, index) => (
						<button
							type="button"
							onClick={() => setPicked(label)}
							{...fluidHoverItem(index(), s.row)}
						>
							{label}
						</button>
					)}
				</For>
			</div>
			<p data-testid="fluid-hover-picked" {...text({ tone: 'muted' })}>
				Picked: {picked()}
			</p>
		</div>
	)
}

/** A row that cannot take a click is never lit and lights no neighbour. */
export function FluidHoverDisabled() {
	return (
		<div {...stylex.props(s.column)}>
			<div
				data-testid="fluid-hover-list"
				ref={fluidHover()}
				{...fluidHoverList(s.list)}
			>
				<For each={mailboxes}>
					{(label, index) => (
						<button
							type="button"
							disabled={label === 'Sent'}
							{...fluidHoverItem(
								index(),
								s.row,
								label === 'Sent' && s.disabled,
							)}
						>
							{label}
						</button>
					)}
				</For>
			</div>
		</div>
	)
}

/**
 * With `nearest`, `axis: 'x'` picks by column; `axis: 'xy'` by straight-line
 * distance.
 */
export function FluidHoverAxes() {
	return (
		<div {...stylex.props(s.column)}>
			<div
				data-testid="fluid-hover-x"
				ref={fluidHover({ axis: 'x', nearest: true })}
				{...fluidHoverList(s.strip)}
			>
				<For each={['Day', 'Week', 'Month', 'Year']}>
					{(label, index) => (
						<button type="button" {...fluidHoverItem(index(), s.row, s.cell)}>
							{label}
						</button>
					)}
				</For>
			</div>
			<div
				data-testid="fluid-hover-xy"
				ref={fluidHover({ axis: 'xy', nearest: true })}
				{...fluidHoverList(s.grid)}
			>
				<For each={['A', 'B', 'C', 'D', 'E', 'F']}>
					{(label, index) => (
						<button type="button" {...fluidHoverItem(index(), s.row, s.cell)}>
							{label}
						</button>
					)}
				</For>
			</div>
		</div>
	)
}

const people = [
	{ name: 'Ada Lovelace', role: 'Analyst' },
	{ name: 'Grace Hopper', role: 'Admiral' },
	{ name: 'Edsger Dijkstra', role: 'Professor' },
	{ name: 'Barbara Liskov', role: 'Professor' },
]

/**
 * A table composed from the `table()` style functions: its wrapper is the list,
 * body rows add `fluidHoverIndex(index)`, and header rows leave it out, so they
 * never light.
 */
export function FluidHoverTable() {
	const t = table()
	return (
		<div {...stylex.props(s.column)}>
			<div
				data-testid="fluid-hover-table"
				ref={fluidHover({ highlightStyles: s.square })}
				{...t.wrapper()}
			>
				<table {...t.root()}>
					<thead>
						<tr {...t.headerRow()}>
							<th {...t.head()}>Name</th>
							<th {...t.head()}>Role</th>
						</tr>
					</thead>
					<tbody>
						<For each={people}>
							{(person, index) => (
								<tr {...fluidHoverIndex(index())} {...t.row()}>
									<td {...t.cell()}>{person.name}</td>
									<td {...t.cell()}>{person.role}</td>
								</tr>
							)}
						</For>
					</tbody>
				</table>
			</div>
		</div>
	)
}
