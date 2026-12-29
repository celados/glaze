import type { Meta } from 'storybook-solidjs-vite'

import * as stylex from '@stylexjs/stylex'
import { For } from 'solid-js'

import { KeyCaps } from '../../src/components/kbd'
import { colors, font, size } from '../../src/styles/tokens.stylex'
import { isGlyphKey, kbd, kbdGlyph, kbdGroup } from '../../src/stylex/kbd'
import { previewStory } from '../previews/preview-story'

// `kbd()` / `kbdGroup()`: FF's CommandMenu keycap as a style function. One cap
// per key (⌘ and K are two caps), grouped in an outer <kbd>; a symbol key
// takes `kbdGlyph()` (the sans face).
const meta = { title: 'Fluid/Kbd' } satisfies Meta

export default meta

const s = stylex.create({
	list: {
		display: 'grid',
		gridTemplateColumns: 'auto auto',
		alignItems: 'center',
		columnGap: 24,
		rowGap: 12,
		fontFamily: font.sans,
		fontSize: size.text,
		color: colors.foreground,
	},
})

const rows: [string, string[]][] = [
	['Search', ['⌘', 'K']],
	['New task', ['N']],
	['Toggle theme', ['⌘', '⇧', 'L']],
	['Close', ['Esc']],
]

/** Single keys and combinations. */
export const Default = previewStory(() => (
	<div {...stylex.props(s.list)}>
		<For each={rows}>
			{([label, keys]) => (
				<>
					<span>{label}</span>
					<kbd {...kbdGroup()}>
						<For each={keys}>
							{(key) => (
								<kbd {...(isGlyphKey(key) ? kbdGlyph() : kbd())}>{key}</kbd>
							)}
						</For>
					</kbd>
				</>
			)}
		</For>
	</div>
))

const shortcuts: [string, string | readonly string[]][] = [
	['Search', 'mod+k'],
	['Command palette', 'mod+shift+p'],
	['Submit', 'mod+enter'],
	['Close', 'escape'],
	['Play', 'space'],
	['Move', 'alt+up'],
	['Pre-drawn', '⌘⇧P'],
	['As given', ['Page Up']],
]

/**
 * `KeyCaps`: a shortcut in UI SDK's syntax, one cap per key, formatted for the
 * platform (⌘ on Apple platforms, Ctrl elsewhere) with FF's labels (↵, Esc,
 * Space, the arrows); a pre-drawn combination is one cap per glyph, an array
 * draws its caps as given. Symbol keys in the sans face.
 */
export const Shortcuts = previewStory(() => (
	<div {...stylex.props(s.list)}>
		<For each={shortcuts}>
			{([label, keys]) => (
				<>
					<span>{label}</span>
					<KeyCaps keys={keys} />
				</>
			)}
		</For>
	</div>
))
