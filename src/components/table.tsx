import type { JSX } from '@solidjs/web'

import { createContext, createSignal, omit, Show, useContext } from 'solid-js'

import type { StyleArg } from '../stylex/compose'
import type { TableOptions } from '../stylex/table'

import { attachFluidTable } from '../motion/fluid/table'
import { mergeStyle } from '../stylex/compose'
import { table as tableStyle } from '../stylex/table'
import { motion } from './motion'

type TableState = { active: () => number | null }
const TableContext = createContext<TableState | null>(null)

const merge = (attrs: { class?: string }, extra?: string) =>
	[attrs.class, extra].filter(Boolean).join(' ')

// Every part forwards native attributes and handlers (`id`, `data-*`, `aria-*`,
// `onClick`, ...) to its host element; Glaze's class and state attributes win.

export type TableProps = Omit<
	JSX.HTMLAttributes<HTMLTableElement>,
	'class' | 'children'
> & {
	/**
	 * Pins the table's rows to one step of the density ladder (default 36px,
	 * compact 28px). Omitted, it follows the surrounding size theme.
	 */
	size?: TableOptions['size']
	class?: string
	/** StyleX overrides on the table, composed after Glaze's. */
	styles?: StyleArg
	children?: JSX.Element
}

/**
 * Fluid Functionalism Table: a plain HTML table with one fluid hover highlight
 * drawn behind all of it. Body rows opt in by passing `index`; header rows
 * leave it out, so they never light up.
 */
export function Table(props: TableProps) {
	const [active, setActive] = createSignal<number | null>(null)
	const attach = motion((element: HTMLElement) =>
		attachFluidTable(element, {
			highlight: tableStyle().highlight(),
			onActiveChange: setActive,
		}),
	)
	const native = omit(props, 'size', 'class', 'styles', 'children')
	const parts = () => tableStyle({ size: props.size })
	const table = () => parts().root(props.styles)
	return (
		<TableContext value={{ active }}>
			{/* A div cannot live inside <table>, so the highlight sits in this
			    positioned wrapper behind the table and rows ride above it. */}
			<div ref={attach} {...parts().wrapper()}>
				<table
					{...native}
					{...table()}
					class={merge(table(), props.class)}
					style={mergeStyle(table().style, props.style)}
				>
					{props.children}
				</table>
			</div>
		</TableContext>
	)
}

export type TableSectionProps = JSX.HTMLAttributes<HTMLTableSectionElement>

export function TableHeader(props: TableSectionProps) {
	return <thead {...props} />
}

export function TableBody(props: TableSectionProps) {
	return <tbody {...props} />
}

export type TableRowProps = Omit<
	JSX.HTMLAttributes<HTMLTableRowElement>,
	'class' | 'children'
> & {
	/** Hover and lit-row position; body rows pass it, header rows omit it. */
	index?: number
	class?: string
	/** StyleX overrides for the row, composed after Glaze's. */
	styles?: StyleArg
	children?: JSX.Element
}

export function TableRow(props: TableRowProps) {
	const table = useContext(TableContext)
	const native = omit(props, 'index', 'class', 'styles', 'children')
	// Members, not same-scope arrows: StyleX inlines the latter at build time.
	const view = {
		get body() {
			return props.index !== undefined
		},
		get lit() {
			return props.index !== undefined && table?.active() === props.index
		},
		get hidden() {
			const lit = table?.active() ?? null
			const index = props.index
			return (
				lit !== null &&
				(index !== undefined ? index === lit || index === lit - 1 : lit === 0)
			)
		},
	}
	const attrs = () => {
		// The lit row and its hidden rules are the fluid hover's state.
		const parts = tableStyle({ lit: view.lit, ruleHidden: view.hidden })
		return view.body ? parts.row(props.styles) : parts.headerRow(props.styles)
	}
	return (
		<tr
			{...native}
			data-fluid-hover-index={props.index}
			{...attrs()}
			class={merge(attrs(), props.class)}
			style={mergeStyle(attrs().style, props.style)}
		>
			{props.children}
		</tr>
	)
}

export type TableEmptyProps = Omit<
	JSX.HTMLAttributes<HTMLTableRowElement>,
	'class' | 'children' | 'title'
> & {
	/** How many columns the message spans: the table's column count. */
	columns: number
	/** One short line saying what belongs here. */
	title?: JSX.Element
	/** One line on how rows get here. */
	description?: JSX.Element
	/** The control that creates the first row, e.g. a Button. */
	action?: JSX.Element
	/**
	 * The height to hold, in body rows, so filling the table doesn't shift what
	 * sits under it.
	 *
	 * @default 3
	 */
	rows?: number
	class?: string
	/** StyleX overrides on the message box, composed after Glaze's. */
	styles?: StyleArg
}

/**
 * Rendered in place of the body rows when there are none (FF TableEmpty). Not a
 * fluid hover item (no `index`), so it never lights up.
 */
export function TableEmpty(props: TableEmptyProps) {
	const native = omit(
		props,
		'columns',
		'title',
		'description',
		'action',
		'rows',
		'class',
		'styles',
	)
	const parts = () => tableStyle({ emptyRows: props.rows })
	const message = () => parts().emptyMessage(props.styles)
	return (
		<tr {...native} data-slot="table-empty" class={props.class}>
			<td colspan={props.columns} {...parts().emptyCell()}>
				<div {...message()}>
					{/* Each slot is read once, by `when`: a second read would build a
					    second copy of its JSX, detached from the server's nodes. */}
					<Show when={props.title}>
						{(title) => <span {...parts().emptyTitle()}>{title()}</span>}
					</Show>
					<Show when={props.description}>
						{(description) => (
							<span {...parts().emptyDescription()}>{description()}</span>
						)}
					</Show>
					<Show when={props.action}>
						{(action) => <div {...parts().emptyAction()}>{action()}</div>}
					</Show>
				</div>
			</td>
		</tr>
	)
}

type CellOwn = {
	class?: string
	/** StyleX overrides on the cell, composed after Glaze's (FF `className`). */
	styles?: StyleArg
	/** The cell's `colspan`. */
	colSpan?: number
	children?: JSX.Element
}

export type TableHeadProps = Omit<
	JSX.ThHTMLAttributes<HTMLTableCellElement>,
	keyof CellOwn
> &
	CellOwn

export type TableCellProps = Omit<
	JSX.TdHTMLAttributes<HTMLTableCellElement>,
	keyof CellOwn
> &
	CellOwn

export function TableHead(props: TableHeadProps) {
	const native = omit(props, 'class', 'styles', 'colSpan', 'children')
	const attrs = () => tableStyle().head(props.styles)
	return (
		<th
			{...native}
			colspan={props.colSpan}
			{...attrs()}
			class={merge(attrs(), props.class)}
			style={mergeStyle(attrs().style, props.style)}
		>
			{props.children}
		</th>
	)
}

export function TableCell(props: TableCellProps) {
	const native = omit(props, 'class', 'styles', 'colSpan', 'children')
	const attrs = () => tableStyle().cell(props.styles)
	return (
		<td
			{...native}
			colspan={props.colSpan}
			{...attrs()}
			class={merge(attrs(), props.class)}
			style={mergeStyle(attrs().style, props.style)}
		>
			{props.children}
		</td>
	)
}
