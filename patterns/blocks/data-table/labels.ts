// Every word DataTable shows or announces. Pass a partial set to
// `createDataTable({ labels })`; what is left out stays English. An app with a
// locale API maps its messages here; `zhCNLabels` is a ready-made set.

export type DataTableLabels = {
	/** The empty body's title when no `empty.title` is given. */
	noResults: string
	/** The empty body's button while a search or filter is set. */
	clearSearch: string
	sortAscending: string
	sortDescending: string
	clearSort: string
	hideColumn: string
	freezeColumns: string
	unfreezeColumns: string
	/** The column-resize handle's name. */
	resizeColumn: (column: string) => string
	selectAllRows: string
	selectRow: string
	/** The ⋯ button's name, when `rowActionsColumn` gives none. */
	rowActions: string
	/** The search's placeholder and name, when DataTableSearch gives none. */
	search: string
	/** The Columns menu's button, when DataTableViewOptions gives none. */
	columns: string
	rowsPerPage: string
	previousPage: string
	nextPage: string
	page: (page: number, pageCount: number) => string
	/** The footer with one page: "12 rows". */
	rowCount: (total: number) => string
	/** The footer over pages: "8 / 12 rows". */
	pageRowCount: (shown: number, total: number) => string
	/** The footer while rows are selected: "3 of 12 rows selected". */
	selectedCount: (selected: number, total: number) => string
	/** The selection bar's name. */
	selectedRows: string
	/** The selection bar's count: "3 selected". */
	selected: (count: number) => string
	actions: string
	/** The ⌘K menu's title and the shortcut's description. */
	selectionActions: string
	/** The ⌘K menu's field: "Act on 3 rows…". */
	actOn: (count: number) => string
	searchActions: string
	noActionMatches: string
	clearSelection: string
}

const rows = (n: number) => (n === 1 ? 'row' : 'rows')

export const englishLabels: DataTableLabels = {
	noResults: 'No results',
	clearSearch: 'Clear search',
	sortAscending: 'Sort ascending',
	sortDescending: 'Sort descending',
	clearSort: 'Clear sort',
	hideColumn: 'Hide column',
	freezeColumns: 'Freeze up to here',
	unfreezeColumns: 'Unfreeze columns',
	resizeColumn: (column) => `Resize ${column}`,
	selectAllRows: 'Select all rows',
	selectRow: 'Select row',
	rowActions: 'Row actions',
	search: 'Search…',
	columns: 'Columns',
	rowsPerPage: 'Rows per page',
	previousPage: 'Previous page',
	nextPage: 'Next page',
	page: (page, pageCount) => `Page ${page} of ${pageCount}`,
	rowCount: (total) => `${total} ${rows(total)}`,
	pageRowCount: (shown, total) => `${shown} / ${total} ${rows(total)}`,
	selectedCount: (selected, total) =>
		`${selected} of ${total} ${rows(total)} selected`,
	selectedRows: 'Selected rows',
	selected: (count) => `${count} selected`,
	actions: 'Actions',
	selectionActions: 'Selection actions',
	actOn: (count) => `Act on ${count} ${rows(count)}…`,
	searchActions: 'Search actions',
	noActionMatches: 'No action matches.',
	clearSelection: 'Clear selection',
}

export const zhCNLabels: DataTableLabels = {
	noResults: '没有结果',
	clearSearch: '清除搜索',
	sortAscending: '升序',
	sortDescending: '降序',
	clearSort: '取消排序',
	hideColumn: '隐藏列',
	freezeColumns: '冻结到此列',
	unfreezeColumns: '取消冻结',
	resizeColumn: (column) => `调整「${column}」列宽`,
	selectAllRows: '全选',
	selectRow: '选择此行',
	rowActions: '行操作',
	search: '搜索…',
	columns: '显示列',
	rowsPerPage: '每页行数',
	previousPage: '上一页',
	nextPage: '下一页',
	page: (page, pageCount) => `第 ${page} / ${pageCount} 页`,
	rowCount: (total) => `共 ${total} 行`,
	pageRowCount: (shown, total) => `${shown} / ${total} 行`,
	selectedCount: (selected, total) => `已选 ${selected} / ${total} 行`,
	selectedRows: '已选中的行',
	selected: (count) => `已选 ${count} 项`,
	actions: '操作',
	selectionActions: '批量操作',
	actOn: (count) => `对 ${count} 行执行…`,
	searchActions: '搜索操作',
	noActionMatches: '没有匹配的操作。',
	clearSelection: '取消选择',
}
