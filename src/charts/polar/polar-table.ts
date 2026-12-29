// What the polar charts' table builders share (pie/pie-table.ts, ring/ring-table.ts, radar/radar-table.ts): a single-carrier prop is `prop?: Props | boolean`, `true` meaning the carrier with no props.

/** The props of a single-carrier data prop: `true` is the carrier without props, `false` and `undefined` leave it out. */
export const oneOf = <T extends object>(
	value: T | boolean | undefined,
): T | undefined =>
	value === true
		? ({} as T)
		: value === false || value === undefined
			? undefined
			: value
