import { renderToString } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'
import { expect, test } from 'vitest'

import * as violet from '../../../src/styles/brands/violet.stylex'
import { region } from '../../../src/styles/regions'
import { SelectInside } from '../../../stories/foundations/regions.stories'

// `region()` server-rendered (docs/color-regions.md): the region's own classes
// (its brand's scale, the ground's role themes, its paint) are on its element
// in the server HTML, and a Select open inside renders its list there too, so
// the first paint is the region and its page-colored list before hydration.
// The hydrated side is tests/ssr/hydration/components/regions.tsx.

/** The opening tag of the element marked `data-testid="<id>"`. */
const tag = (html: string, id: string) => {
	const at = html.indexOf(`data-testid="${id}"`)
	expect(at, id).toBeGreaterThan(-1)
	return html.slice(html.lastIndexOf('<', at), html.indexOf('>', at) + 1)
}

test('a tint and a solid region server-render their classes and an open list', () => {
	const html = renderToString(() => <SelectInside />)
	for (const ground of ['tint', 'solid'] as const) {
		const open = tag(html, `region-${ground}`)
		const classes = open.match(/class="([^"]*)"/)?.[1]?.split(' ') ?? []
		const expected = stylex.props(...region({ ground, brand: violet })).class
		expect(expected, ground).toBeTruthy()
		for (const name of expected!.split(' '))
			expect(classes, `${ground} ${name}`).toContain(name)
		// The region's section (the tint's ends where the solid's begins) holds
		// its open list.
		const start = html.indexOf(open)
		const end =
			ground === 'tint'
				? html.indexOf('data-testid="region-solid"')
				: html.length
		const section = html.slice(start, end)
		expect(section, ground).toMatch(/role="listbox"/)
		expect(section, ground).toMatch(
			/aria-selected="true"[^>]*>(?:(?!<\/div>).)*Yearly/s,
		)
	}
	// The two grounds differ: the solid region's ground themes are not the tint's.
	const tint = stylex.props(...region({ ground: 'tint', brand: violet })).class
	const solid = stylex.props(
		...region({ ground: 'solid', brand: violet }),
	).class
	expect(tint).not.toBe(solid)
})
