// Ported from bklit-tanstack-charts (MIT) migrated/charts/kit/erase.ts at 9bdabac.
/** TanStack's mark / definition / renderer generics are invariant in the datum and scale types, which these builders erase;
 * every unchecked boundary cast goes through here. */
export function erase(value: unknown): never {
	return value as never
}
