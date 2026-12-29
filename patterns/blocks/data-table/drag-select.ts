import type { RowData } from '@tanstack/table-core'

import type { DataTableRow, TanStackTable } from './table'

// Drag down the boxes to select (or clear) a run of rows (FF's
// `startDragSelect`, registry/default/data-table.tsx). DOM only: the select
// column calls it from a press on a row's box.

/** Scrolls toward an edge inside this zone, in px. */
const ZONE = 48

/**
 * Starts a drag selection from a press on `row`'s box. The row pressed sets
 * the direction: start on an empty box and the drag checks every row it
 * covers, start on a checked one and it clears them. It covers a range from
 * that row to the row under the pointer, not a trail: back off a row and it
 * returns to how it was before the press. Near the scroll box's top or bottom
 * edge (clear of a stuck header) the box scrolls and the range follows. Escape,
 * a cancelled pointer or the window losing focus put the whole selection back.
 * The pressed row flips on the press, so the box answers at once, and the click
 * the press ends in is swallowed; a press that never leaves its row is that
 * click. At most one selection update a frame. `onEnd` hears the row the range
 * ended on (the next shift-click's anchor) when the drag is kept.
 *
 * Requires the body's rows as `tbody > tr[data-row-id]` in page order.
 */
export function startDragSelect<TData extends RowData>(
	event: PointerEvent,
	table: TanStackTable<TData>,
	row: DataTableRow<TData>,
	onEnd: (anchorId: string) => void,
) {
	if (
		event.button !== 0 ||
		event.shiftKey ||
		event.ctrlKey ||
		event.metaKey ||
		event.altKey ||
		event.defaultPrevented ||
		!row.getCanSelect()
	)
		return
	const hit = event.currentTarget as HTMLElement
	const tbody = hit.closest('tbody')
	if (!tbody) return
	const trs = () => [
		...tbody.querySelectorAll<HTMLElement>(':scope > tr[data-row-id]'),
	]
	const startIndex = trs().findIndex((tr) => tr.dataset.rowId === row.id)
	if (startIndex === -1) return

	const value = !row.getIsSelected()
	const snapshot = table.store.state.rowSelection
	const pointerId = event.pointerId
	const slop = event.pointerType === 'touch' ? 10 : 2
	const startY = event.clientY
	let y = event.clientY
	let current = startIndex
	let applied = -1
	let gate = 0
	let dragging = false
	let frame = 0
	let last = 0

	// The nearest box that scrolls vertically, else the page.
	let box: HTMLElement | null = tbody.parentElement
	while (box && box !== document.body && box !== document.documentElement) {
		const overflow = getComputedStyle(box).overflowY
		if (
			(overflow === 'auto' || overflow === 'scroll') &&
			box.scrollHeight > box.clientHeight
		)
			break
		box = box.parentElement
	}
	const scroller =
		box && box !== document.body && box !== document.documentElement
			? box
			: null
	const head = tbody.parentElement?.querySelector('thead')

	const apply = (to: number) => {
		const list = trs()
		const lo = Math.min(startIndex, to)
		const hi = Math.max(startIndex, to)
		const next = { ...snapshot }
		for (let i = lo; i <= hi; i++) {
			const id = list[i]?.dataset.rowId
			if (!id) continue
			const r = table.getRow(id, true)
			if (!r?.getCanSelect()) continue
			if (value) next[id] = true
			else delete next[id]
		}
		applied = to
		table.setRowSelection(() => next)
	}
	// The first change goes out at once; more in the same frame wait for it,
	// and only the latest is applied.
	const request = () => {
		if (gate || current === applied) return
		apply(current)
		gate = requestAnimationFrame(() => {
			gate = 0
			request()
		})
	}

	/** The row at the pointer's height, clamped to the first and last. */
	const indexAt = (clientY: number) => {
		const list = trs()
		for (let i = 0; i < list.length; i++)
			if (clientY < list[i]!.getBoundingClientRect().bottom) return i
		return list.length - 1
	}

	const track = () => {
		const index = indexAt(y)
		if (!dragging) {
			if (index === startIndex || Math.abs(y - startY) < slop) return
			dragging = true
			document.getSelection()?.removeAllRanges()
		}
		if (index === current) return
		current = index
		request()
	}

	// Scrolls toward an edge the pointer is near and has moved toward:
	// depth² × 14px a frame at 60Hz, faster the deeper into the zone.
	const tick = (now: number) => {
		frame = requestAnimationFrame(tick)
		const dt = last ? Math.min(now - last, 50) / (1000 / 60) : 1
		last = now
		if (!dragging) return
		const rect = scroller?.getBoundingClientRect()
		let top = rect ? rect.top : 0
		const bottom = rect ? rect.bottom : window.innerHeight
		const headBottom = head?.getBoundingClientRect().bottom
		if (
			headBottom !== undefined &&
			headBottom > top &&
			headBottom < top + ZONE * 2
		)
			top = headBottom
		let step = 0
		if (y > bottom - ZONE && y > startY + slop) {
			const depth = Math.min(1, (y - (bottom - ZONE)) / ZONE)
			step = Math.max(1, depth * depth * 14)
		} else if (y < top + ZONE && y < startY - slop) {
			const depth = Math.min(1, (top + ZONE - y) / ZONE)
			step = -Math.max(1, depth * depth * 14)
		}
		if (!step) return
		if (scroller) scroller.scrollTop += step * dt
		else window.scrollBy(0, step * dt)
	}

	const onMove = (ev: PointerEvent) => {
		if (ev.pointerId !== pointerId) return
		y = ev.clientY
		track()
	}
	// A scroll (the edge's or the wheel's) moves rows under a still pointer.
	const onScroll = () => track()
	const onKey = (ev: KeyboardEvent) => {
		if (ev.key !== 'Escape' || !dragging) return
		// Not the table's Escape (clear all) nor a dialog's around it.
		ev.preventDefault()
		ev.stopPropagation()
		end(false)
	}
	const noSelect = (ev: Event) => ev.preventDefault()
	// The click the press ends in would toggle the pressed row again: the press
	// already did. Gone after that click, the next press or a task, so it never
	// eats a later one. A keyboard click (`detail` 0) passes.
	const swallowClick = (ev: MouseEvent) => {
		if (ev.detail === 0) return
		ev.preventDefault()
		ev.stopPropagation()
		unswallow()
	}
	const unswallow = () => {
		window.removeEventListener('click', swallowClick, true)
		window.removeEventListener('pointerdown', unswallow, true)
	}
	const onUp = (ev: PointerEvent) => {
		if (ev.pointerId === pointerId) end(true)
	}
	const onCancel = (ev: PointerEvent) => {
		if (ev.pointerId === pointerId) end(false)
	}
	const onBlur = () => end(false)

	const cleanup = () => {
		cancelAnimationFrame(frame)
		cancelAnimationFrame(gate)
		window.removeEventListener('pointermove', onMove)
		window.removeEventListener('pointerup', onUp)
		window.removeEventListener('pointercancel', onCancel)
		window.removeEventListener('blur', onBlur)
		window.removeEventListener('keydown', onKey, true)
		;(scroller ?? window).removeEventListener('scroll', onScroll)
		document.removeEventListener('selectstart', noSelect)
	}
	function end(keep: boolean) {
		cleanup()
		if (!keep) table.setRowSelection(() => snapshot)
		else {
			// Whatever the last frame held back.
			if (current !== applied) apply(current)
			onEnd(trs()[current]?.dataset.rowId ?? row.id)
		}
		window.addEventListener('click', swallowClick, true)
		window.addEventListener('pointerdown', unswallow, true)
		setTimeout(unswallow)
	}

	// A touch would otherwise hand the pointer to the browser's scrolling.
	hit.releasePointerCapture?.(pointerId)
	window.addEventListener('pointermove', onMove)
	window.addEventListener('pointerup', onUp)
	window.addEventListener('pointercancel', onCancel)
	window.addEventListener('blur', onBlur)
	window.addEventListener('keydown', onKey, true)
	;(scroller ?? window).addEventListener('scroll', onScroll, { passive: true })
	document.addEventListener('selectstart', noSelect)
	frame = requestAnimationFrame(tick)
	// The pressed row answers now; its click is swallowed on release.
	apply(startIndex)
}
