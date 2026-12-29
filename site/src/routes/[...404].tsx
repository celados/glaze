import { colors, typography } from '@celados/glaze/tokens.stylex'
import { Title } from '@solidjs/meta'
import { httpStatus } from '@solidjs/web'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	page: {
		maxWidth: 680,
		marginInline: 'auto',
		paddingInline: 24,
		paddingBlock: 96,
	},
	title: { margin: 0, fontSize: typography.fontSize7 },
	text: { color: colors.mutedForeground },
})

export default function NotFound() {
	// The server render answers 404; the client call is a no-op.
	httpStatus(404)
	return (
		<section {...stylex.attrs(s.page)}>
			<Title>Not found · Glaze</Title>
			<h1 {...stylex.attrs(s.title)}>Page not found</h1>
			<p {...stylex.attrs(s.text)}>
				<a href="/docs" link>
					Back to the docs
				</a>
			</p>
		</section>
	)
}
