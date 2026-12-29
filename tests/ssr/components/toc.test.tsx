import { renderToString } from '@solidjs/web'
import { createRoot } from 'solid-js'
import { describe, expect, test } from 'vitest'

import { Toc } from '../../../src/components/toc'
import {
	createHeadings,
	createToc,
	tocLevel,
	tocMinDepth,
} from '../../../src/primitives/toc'

const items = [
	{ id: 'overview', label: 'Overview', depth: 2 },
	{ id: 'details', label: 'Details', depth: 3 },
	{ id: 'finish', label: 'Finish', depth: 2 },
]

describe('Toc SSR and primitive', () => {
	test('the server draws the closed rail: one link per section, the first one current', () => {
		const html = renderToString(() => <Toc items={items} />)
		expect(html).toContain('<nav')
		expect(html).toContain('aria-label="Table of contents"')
		expect(html).toContain('data-slot="toc"')
		expect(html).toContain('data-side="left"')
		expect(html).toContain('href="#overview"')
		expect(html).toContain('href="#details"')
		expect(html).toContain('href="#finish"')
		// The rail's length is CSS from the server on, so the bars stand before hydration.
		expect(html).toContain('--toc-count')
		// The first section is current on the server and until the client reads the page.
		expect(html.match(/aria-current="location"/g)).toHaveLength(1)
		expect(html).toMatch(/href="#overview"[^>]*aria-current="location"/)
		expect(html).not.toContain('data-open')
	})

	test('a controlled activeId is what the server marks, and null marks none', () => {
		const html = renderToString(() => <Toc items={items} activeId="finish" />)
		expect(html).toMatch(/href="#finish"[^>]*aria-current="location"/)
		expect(html.match(/aria-current="location"/g)).toHaveLength(1)
		expect(
			renderToString(() => <Toc items={items} activeId={null} />),
		).not.toContain('aria-current="location"')
	})

	test('no items render nothing', () => {
		expect(renderToString(() => <Toc items={[]} />)).not.toContain('<nav')
	})

	test('forwards native attributes and swaps the host through render', () => {
		const html = renderToString(() => (
			<Toc
				id="doc-toc"
				items={items}
				side="right"
				aria-label="Sections"
				data-testid="doc-toc"
				render={(props) => <aside {...props} />}
			/>
		))
		expect(html).toContain('<aside')
		expect(html).not.toContain('<nav')
		expect(html).toContain('id="doc-toc"')
		expect(html).toContain('aria-label="Sections"')
		expect(html).toContain('data-testid="doc-toc"')
		expect(html).toContain('data-side="right"')
	})

	test('createToc is SSR-safe: the first section until the page is read, a controlled id over it', () => {
		createRoot((dispose) => {
			const ids = () => items.map((item) => item.id)
			const toc = createToc({ ids })
			expect(toc.activeId()).toBe('overview')
			expect(toc.isActive('overview')).toBe(true)
			expect(toc.scroller()).toBeNull()
			expect(createToc({ ids, activeId: () => 'finish' }).activeId()).toBe(
				'finish',
			)
			expect(createToc({ ids, activeId: () => null }).activeId()).toBeNull()
			expect(createToc({ ids: () => [] }).activeId()).toBeNull()
			dispose()
		})
	})

	test('createHeadings is empty on the server', () => {
		createRoot((dispose) => {
			const headings = createHeadings(() => null)
			expect(headings()).toEqual([])
			dispose()
		})
	})

	test('levels count from the shallowest depth, up to 3', () => {
		expect(tocMinDepth([])).toBe(0)
		expect(tocMinDepth(items)).toBe(2)
		expect(tocLevel(2, 2)).toBe(1)
		expect(tocLevel(3, 2)).toBe(2)
		expect(tocLevel(4, 2)).toBe(3)
		expect(tocLevel(6, 2)).toBe(3)
		expect(tocLevel(undefined, 2)).toBe(1)
	})
})
