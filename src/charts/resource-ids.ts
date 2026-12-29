// Resource id scoping shared by the definition builders and the hidden <defs> host
// (components/chart/resource-host). Ported from bklit-tanstack-charts (MIT)
// migrated/charts/kit/resource-host.tsx at 9bdabac (its pure helpers).

/** Scopes one consumer resource id to the mount so two charts never share an id. */
export const scopedResourceId = (idPrefix: string, id: string): string =>
	id.startsWith(`${idPrefix}-`) ? id : `${idPrefix}-${id}`

/** Rewrites url(#id) paints to the scoped id; solid paints pass through. */
export const scopePaintUrl = (paint: string, idPrefix: string): string =>
	paint.replaceAll(
		/url\(#([^)]+)\)/gu,
		(_match: string, id: string) => `url(#${scopedResourceId(idPrefix, id)})`,
	)
