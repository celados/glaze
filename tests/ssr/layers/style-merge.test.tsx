import { renderToString } from '@solidjs/web'
import { createComponent } from 'solid-js'
import { expect, test } from 'vitest'

import { Badge } from '../../../src/components/badge'
import { Banner, BannerTitle } from '../../../src/components/banner'
import { Card, CardGroup, CardTitle } from '../../../src/components/card'
import { ChatMessage } from '../../../src/components/chat-message'
import { Spinner } from '../../../src/components/spinner'
import { Table, TableCell } from '../../../src/components/table'
import { aspectRatioStyles } from '../../../src/styles/aspect-ratio.stylex'

// A styled component's own StyleX style (a dynamic part, or a dynamic style the
// app passes in `styles`) and the app's `style` land on the host together, the
// app's values last (src/stylex/compose.ts `mergeStyle`).

const render = (component: unknown, props: object) =>
	renderToString(() => createComponent(component as never, props as never))

const hostStyle = (html: string) => /style="([^"]*)"/.exec(html)?.[1] ?? ''

test("CardGroup keeps the app's style beside its column variable", () => {
	const style = hostStyle(
		render(CardGroup, { columns: 2, style: { width: '400px' } }),
	)
	expect(style).toContain('width:400px')
	expect(style).toMatch(/--[\w-]+:2/)
})

// A dynamic style in `styles` puts an inline variable on the host.
const dynamic = aspectRatioStyles.ratio(3)

test.each([
	['Badge', Badge, {}],
	['Banner', Banner, {}],
	['BannerTitle', BannerTitle, {}],
	['Card', Card, {}],
	['CardTitle', CardTitle, {}],
	['ChatMessage', ChatMessage, { from: 'user' }],
	['Spinner', Spinner, {}],
	['Table', Table, {}],
	['TableCell', TableCell, {}],
])(
	"%s keeps the app's style beside a dynamic `styles`",
	(_, component, props) => {
		const html = render(component, {
			...props,
			styles: dynamic,
			style: { width: '400px' },
			'data-probe': '',
		})
		const tag = /<[^>]*data-probe[^>]*>/.exec(html)?.[0] ?? ''
		expect(tag).toContain('width:400px')
		expect(tag).toContain('--aspect-ratio:3')
	},
)
