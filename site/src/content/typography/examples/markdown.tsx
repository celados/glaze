import { Markdown } from '@celados/glaze/markdown'
import * as stylex from '@stylexjs/stylex'

const s = stylex.create({
	frame: { width: 'min(100%, 520px)' },
})

const sample = `## Release notes

Version 2.4 brings **faster sync** and a quieter inbox. Read the
[migration guide](#) before upgrading.

- Threads load as you scroll
- Mentions notify once per thread

| Plan | Seats | Price |
| --- | --- | --- |
| Team | 10 | $8 |
| Business | 50 | $14 |

Run \`sync --full\` after the upgrade.`

export default function TypographyMarkdown() {
	return (
		<div {...stylex.props(s.frame)}>
			<Markdown text={sample} />
		</div>
	)
}
