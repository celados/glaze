import {
	IconBell,
	IconFolder,
	IconInbox,
	IconSearch,
	IconSettings,
	IconTrash,
} from '@celados/glaze/icons'
import { text } from '@celados/glaze/stylex/text'
import { spacing } from '@celados/glaze/tokens.stylex'
import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

const s = stylex.create({
	rows: { display: 'grid', gap: spacing.space4 },
	row: { display: 'flex', alignItems: 'center', gap: spacing.space4 },
	label: { width: 140, flexShrink: 0 },
	// Sit the glyph on the text's middle rather than its baseline.
	inline: { verticalAlign: '-0.125em' },
})

const glyphs = [
	IconInbox,
	IconSearch,
	IconFolder,
	IconBell,
	IconSettings,
	IconTrash,
]

export default function IconsSizing() {
	return (
		<div {...stylex.props(s.rows)}>
			<div {...stylex.props(s.row)}>
				<span {...text({ role: 'caption', tone: 'muted' }, s.label)}>
					1em of 13px text
				</span>
				<span {...text({ role: 'body' })}>
					Move it to{' '}
					<IconInbox aria-hidden="true" {...stylex.props(s.inline)} /> Inbox or{' '}
					<IconTrash aria-hidden="true" {...stylex.props(s.inline)} /> Trash.
				</span>
			</div>
			<div {...stylex.props(s.row)}>
				<span {...text({ role: 'caption', tone: 'muted' }, s.label)}>
					size 20, stroke 1.5
				</span>
				<For each={glyphs}>
					{(Glyph) => <Glyph aria-hidden="true" size={20} strokeWidth={1.5} />}
				</For>
			</div>
			<div {...stylex.props(s.row)}>
				<span {...text({ role: 'caption', tone: 'muted' }, s.label)}>
					size 20, stroke 2
				</span>
				<For each={glyphs}>
					{(Glyph) => <Glyph aria-hidden="true" size={20} />}
				</For>
			</div>
			<div {...stylex.props(s.row)}>
				<span {...text({ role: 'caption', tone: 'muted' }, s.label)}>
					currentColor
				</span>
				<span {...text({ role: 'body', tone: 'danger' }, s.row)}>
					<For each={glyphs}>
						{(Glyph) => (
							<Glyph aria-hidden="true" size={20} strokeWidth={1.5} />
						)}
					</For>
				</span>
			</div>
		</div>
	)
}
