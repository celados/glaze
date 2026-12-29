// The chart's configuration table: role -> props in declaration order. The migration built it from
// config-carrier children (React.Children); Glaze builds it from data props (tableOf), and every
// builder reads it unchanged through `propsFor`. Paint order between roles follows declaration
// order (`declaredBefore`), so a chart component lists its entries in the order they paint.

export type ChildTable = ReadonlyMap<string, readonly Record<string, unknown>[]>

// Declaration position of each entry's props.
const declarationIndex = new WeakMap<WeakKey, number>()

/** Builds a table from `[role, props]` entries in paint order; `undefined`, `false` and `null` entries are skipped. */
export const tableOf = (
	entries: readonly (readonly [string, object | false | null | undefined])[],
): ChildTable => {
	const table = new Map<string, Record<string, unknown>[]>()
	let position = 0
	for (const [role, props] of entries) {
		if (!props) continue
		declarationIndex.set(props, position++)
		const list = table.get(role)
		// SAFETY: entries are plain prop records.
		if (list === undefined) table.set(role, [props as Record<string, unknown>])
		else list.push(props as Record<string, unknown>)
	}
	return table
}

/** True when `props` was declared before every entry of `roles` (or no such entry exists). */
export const declaredBefore = (
	table: ChildTable,
	props: WeakKey,
	roles: readonly string[],
): boolean => {
	const at = declarationIndex.get(props) ?? Number.POSITIVE_INFINITY
	return roles.every((role) =>
		(table.get(role) ?? []).every(
			(other) => at < (declarationIndex.get(other) ?? Number.POSITIVE_INFINITY),
		),
	)
}

/** All props for one role, typed by the caller. */
export const propsFor = <Props>(
	table: ChildTable,
	role: string,
): readonly Props[] =>
	// SAFETY: the role is the discriminant; entries of one role share one prop shape.
	(table.get(role) ?? []) as readonly Props[]

/** Class names joined, skipping empty parts. */
export const joinClasses = (
	...parts: readonly (string | false | undefined)[]
): string =>
	parts
		.filter((part) => part !== undefined && part !== false && part !== '')
		.join(' ')
