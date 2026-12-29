import { colors } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

import {
	Citation,
	Citations,
	type CitationItem,
} from '~/patterns/agents/citations'

const s = stylex.create({
	root: { display: 'grid', width: '100%', maxWidth: 512, gap: 16 },
	answer: {
		margin: 0,
		fontSize: 16,
		lineHeight: '26px',
		color: colors.foreground,
	},
})

const sources: CitationItem[] = [
	{
		id: 'solid',
		title: 'Solid documentation',
		domain: 'docs.solidjs.com',
		url: 'https://docs.solidjs.com/',
	},
	{
		id: 'wai',
		title: 'WAI accessibility patterns',
		domain: 'w3.org',
		url: 'https://www.w3.org/WAI/ARIA/apg/',
	},
	{
		id: 'mdn',
		title: 'Using the Popover API',
		domain: 'developer.mozilla.org',
		url: 'https://developer.mozilla.org/en-US/docs/Web/API/Popover_API/Using',
	},
]

export default function CitationsBasic() {
	return (
		<div {...stylex.props(s.root)}>
			<p {...stylex.props(s.answer)}>
				Keep the list’s state in one signal and derive the rest{' '}
				<Citation citationId="solid" index={1} idPrefix="answer-source" />, give
				the disclosure a real button with <code>aria-expanded</code>{' '}
				<Citation citationId="wai" index={2} idPrefix="answer-source" />, and
				let the browser put the menu in the top layer{' '}
				<Citation citationId="mdn" index={3} idPrefix="answer-source" />.
			</p>
			<Citations idPrefix="answer-source" citations={sources} />
		</div>
	)
}
