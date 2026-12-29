// Derived from pinned beUI components/agents/ai-sidebar.tsx; see docs/provenance.md.
export type SidebarResourceKind = 'folder' | 'project' | 'file' | 'bookmark'

export interface SidebarResource {
	id: string
	label: string
	kind: SidebarResourceKind
	children?: SidebarResource[]
	disabled?: boolean
}

export type SidebarResourceDropPosition = 'before' | 'inside' | 'after'

export interface SidebarResourceMove {
	itemId: string
	targetId: string | null
	position: SidebarResourceDropPosition
}

/**
 * The moves this row can make right now, the same four the keyboard offers on
 * `Alt+Shift+Arrow`. A pointer drag is the fast path for them; a finger has no
 * drag to give, so the row menu carries them too. Absent keys are moves this
 * row cannot make from where it sits.
 */
export interface SidebarResourceMoveCommands {
	up?: () => void
	down?: () => void
	into?: { label: string; run: () => void }
	out?: () => void
}

export interface SidebarResourceMenuControls {
	close: () => void
	rename: () => void
	moves: SidebarResourceMoveCommands
}

export interface FlatResource {
	item: SidebarResource
	depth: number
	parentId: string | null
}

export interface DropTarget {
	id: string | null
	position: SidebarResourceDropPosition
}

export function canContain(item: SidebarResource) {
	return item.kind === 'folder' || item.kind === 'project'
}

export function flattenResources(
	items: SidebarResource[],
	expanded: Set<string>,
	depth = 0,
	parentId: string | null = null,
): FlatResource[] {
	return items.flatMap((item) => {
		const row = { item, depth, parentId }
		if (!item.children?.length || !expanded.has(item.id)) return [row]
		return [
			row,
			...flattenResources(item.children, expanded, depth + 1, item.id),
		]
	})
}

export function findResource(
	items: SidebarResource[],
	id: string,
): SidebarResource | undefined {
	for (const item of items) {
		if (item.id === id) return item
		const child = item.children ? findResource(item.children, id) : undefined
		if (child) return child
	}
}

export function containsResource(item: SidebarResource, id: string): boolean {
	return (
		item.id === id ||
		item.children?.some((child) => containsResource(child, id)) === true
	)
}

function removeResource(
	items: SidebarResource[],
	id: string,
): { items: SidebarResource[]; removed?: SidebarResource } {
	let removed: SidebarResource | undefined
	const next: SidebarResource[] = []

	for (const item of items) {
		if (item.id === id) {
			removed = item
			continue
		}

		if (item.children?.length) {
			const childResult = removeResource(item.children, id)
			if (childResult.removed) {
				removed = childResult.removed
				next.push({ ...item, children: childResult.items })
				continue
			}
		}

		next.push(item)
	}

	return { items: next, removed }
}

function insertResource(
	items: SidebarResource[],
	resource: SidebarResource,
	targetId: string | null,
	position: SidebarResourceDropPosition,
): SidebarResource[] {
	if (targetId === null) return [...items, resource]

	const next: SidebarResource[] = []
	for (const item of items) {
		if (item.id === targetId) {
			if (position === 'before') next.push(resource, item)
			else if (position === 'after') next.push(item, resource)
			else
				next.push({ ...item, children: [...(item.children ?? []), resource] })
			continue
		}

		if (item.children?.length) {
			next.push({
				...item,
				children: insertResource(item.children, resource, targetId, position),
			})
		} else {
			next.push(item)
		}
	}
	return next
}

export function moveResource(
	items: SidebarResource[],
	move: SidebarResourceMove,
): SidebarResource[] | null {
	const source = findResource(items, move.itemId)
	if (!source || source.disabled) return null
	if (move.targetId && containsResource(source, move.targetId)) return null

	const target = move.targetId ? findResource(items, move.targetId) : undefined
	if (
		move.position === 'inside' &&
		(!target || target.disabled || !canContain(target))
	)
		return null

	const removed = removeResource(items, move.itemId)
	if (!removed.removed) return null
	return insertResource(
		removed.items,
		removed.removed,
		move.targetId,
		move.position,
	)
}

export function renameResource(
	items: SidebarResource[],
	id: string,
	label: string,
): SidebarResource[] {
	return items.map((item) => ({
		...item,
		label: item.id === id ? label : item.label,
		children: item.children
			? renameResource(item.children, id, label)
			: undefined,
	}))
}
