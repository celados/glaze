// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/range.ts at 9bdabac.
/** The indices `0..count-1`. */
export const range = (count: number): number[] =>
	Array.from({ length: count }, (_unused, index) => index)
