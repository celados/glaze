import { Button } from '@celados/glaze/button'
import { input } from '@celados/glaze/stylex/input'
import { text } from '@celados/glaze/stylex/text'
import * as stylex from '@stylexjs/stylex'
import {
	shortcuts,
	useShortcut,
	useShortcutHint,
} from '@ui-sdk/solid/shortcuts'
import { createSignal, onCleanup } from 'solid-js'

const s = stylex.create({
	column: {
		display: 'flex',
		flexDirection: 'column',
		gap: 8,
		width: '100%',
		maxWidth: 384,
	},
	row: { display: 'flex', gap: 8 },
	status: { margin: 0, fontVariantNumeric: 'tabular-nums' },
})

export default function KbdListen() {
	const [saved, setSaved] = createSignal(0)
	const save = () => setSaved((n) => n + 1)
	// A combo with a modifier runs inside the field too. The scope keeps it to
	// this draft: on while focus is inside, off when it leaves.
	useShortcut('mod+s', save, { scope: 'draft', description: 'Save' })
	onCleanup(() => shortcuts.setScope('draft', false))
	const hint = useShortcutHint('mod+s')

	return (
		<div
			{...stylex.props(s.column)}
			onFocusIn={() => shortcuts.setScope('draft', true)}
			onFocusOut={(event) => {
				if (!event.currentTarget.contains(event.relatedTarget as Node | null))
					shortcuts.setScope('draft', false)
			}}
		>
			<div {...stylex.props(s.row)}>
				<input
					value="Release notes, December"
					aria-label="Title"
					{...input()}
				/>
				<Button
					variant="secondary"
					label="Save"
					shortcut="mod+s"
					aria-keyshortcuts={hint.ariaKeyshortcuts()}
					onClick={save}
				/>
			</div>
			<p {...text({ tone: 'muted' }, s.status)} aria-live="polite">
				{saved() === 0
					? 'Not saved yet'
					: `Saved ${saved()} ${saved() === 1 ? 'time' : 'times'}`}
			</p>
		</div>
	)
}
