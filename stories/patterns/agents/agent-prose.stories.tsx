import type { Meta } from 'storybook-solidjs-vite'

import { colors, typography } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'

import { prose } from '../../../patterns/agents/agent-prose'
import { previewStory } from '../../previews/preview-story'

// Agent Prose restyles Markdown another renderer produced (links, inline code,
// lists, paragraphs, code blocks) without rebuilding its nodes: the root carries
// `data-agent-prose` and the `prose(kind)` ref. The
// recipes are shown here on their own.
const meta = { title: 'Patterns/Agents/Agent Prose' } satisfies Meta

export default meta

const s = stylex.create({
	response: {
		width: 'min(100%, 560px)',
		fontSize: typography.fontSize3,
		lineHeight: 1.6,
		color: colors.foreground,
	},
	bubble: {
		width: 'fit-content',
		maxWidth: 'min(100%, 420px)',
		borderRadius: 18,
		paddingInline: 14,
		paddingBlock: 10,
		backgroundColor: colors.muted,
		fontSize: typography.fontSize3,
		lineHeight: 1.5,
		color: colors.foreground,
	},
})

/** The same Markdown output the renderer hands over, with no classes of its own. */
function Markdown() {
	return (
		<>
			<p>
				The release branch is cut. Run <code>bun run release</code> from a clean
				checkout, then follow the <a href="#checklist">release checklist</a>.
			</p>
			<p>Before tagging, confirm:</p>
			<ul>
				<li>the changelog names every breaking change;</li>
				<li>
					<code>verify:consumers</code> passes;
				</li>
				<li>the Storybook deploy is green.</li>
			</ul>
			<ol>
				<li>Bump the version.</li>
				<li>Tag and push.</li>
			</ol>
			<pre>
				<code>{'git tag v1.0.0\ngit push origin v1.0.0'}</code>
			</pre>
		</>
	)
}

/** Response prose: an agent's answer, full width, with roomier rhythm. */
export const Response = previewStory(() => (
	<div
		data-agent-prose="response"
		ref={prose('response')}
		{...stylex.props(s.response)}
	>
		<Markdown />
	</div>
))

/** Bubble prose: the tighter rhythm inside a chat bubble. */
export const Bubble = previewStory(() => (
	<div
		data-agent-prose="bubble"
		ref={prose('bubble')}
		{...stylex.props(s.bubble)}
	>
		<Markdown />
	</div>
))
