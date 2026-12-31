import { renderToString } from '@solidjs/web'
import { expect, test } from 'vitest'

import { Markdown } from '../../../src/components/markdown'
import { renderMarkdown } from '../../../src/primitives/markdown-html'

// Markdown's two renderers on the server (bun run test:ssr): the component
// sends an empty root, `renderMarkdown` the finished HTML.

test('Markdown sends an empty, busy root from the server', () => {
	const html = renderToString(() => (
		<Markdown size="article" text="# Server text" />
	))
	expect(html).toMatch(/<div[^>]*data-markdown="root"[^>]*><\/div>/)
	expect(html).toContain('aria-busy="true"')
	expect(html).not.toContain('Server text')
})

test('renderMarkdown returns finished HTML with raw HTML dropped', () => {
	const html = renderMarkdown(
		'## Docs\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n\n<script>alert(1)</script>\n\n[x](javascript:alert(1))',
	)
	expect(html).toMatch(/<h2[^>]*>Docs<\/h2>/)
	expect(html).toContain('<table')
	expect(html).not.toContain('<script')
	expect(html).not.toContain('javascript:')
})
